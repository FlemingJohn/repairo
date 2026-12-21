import { GoogleGenAI } from "https://esm.sh/@google/genai@3.9.0";

const linkToken = decodeURIComponent(location.pathname.split("/").pop());
const isIntake = location.pathname.startsWith("/video-intake/");
const sessionUrl = isIntake ? `/video-intake/${encodeURIComponent(linkToken)}/session` : `/video-help/${encodeURIComponent(linkToken)}/session`;
const outcomeUrl = `/video-help/${encodeURIComponent(linkToken)}/outcome`;
const submitUrl = `/video-intake/${encodeURIComponent(linkToken)}/submit`;

const intakeFields = [
  { key: "applianceType", label: "Appliance" },
  { key: "problemDescription", label: "Problem" },
  { key: "errorCode", label: "Code on screen" },
  { key: "applianceModel", label: "Model" },
  { key: "purchaseDate", label: "Purchase date" },
];
const intakeValues = {};

const microphoneSampleRate = 16000;
const speakerSampleRate = 24000;
const microphoneChunkSamples = 1600;
const cameraFrameIntervalMs = 1000;
const cameraFrameWidth = 640;
const movementThreshold = 18;
const steadyFramesBeforeRepointing = 2;
const maximumHelpMinutes = 10;
const maximumReconnects = 20;
const closeDelayAfterOutcomeMs = 6000;

const page = {
  statusText: document.getElementById("status-text"),
  startPanel: document.getElementById("start-panel"),
  startButton: document.getElementById("start-button"),
  callPanel: document.getElementById("call-panel"),
  cameraView: document.getElementById("camera-view"),
  highlightLayer: document.getElementById("highlight-layer"),
  stepLabel: document.getElementById("step-label"),
  captions: document.getElementById("captions"),
  muteButton: document.getElementById("mute-button"),
  humanButton: document.getElementById("human-button"),
  endButton: document.getElementById("end-button"),
  resultPanel: document.getElementById("result-panel"),
  resultText: document.getElementById("result-text"),
  intakePanel: document.getElementById("intake-panel"),
  intakeRows: document.getElementById("intake-rows"),
  intakeSubmit: document.getElementById("intake-submit"),
};

function renderIntakeRows() {
  page.intakeRows.innerHTML = "";
  for (const field of intakeFields) {
    const value = intakeValues[field.key];
    const row = document.createElement("div");
    row.className = "intake-row";
    const hasValue = value !== undefined && value !== "";
    row.innerHTML =
      `<span class="intake-label">${field.label}</span>` +
      `<span class="intake-value${hasValue ? "" : " wait"}">${hasValue ? value : "…"}</span>` +
      `<span class="intake-tick${hasValue ? " done" : ""}">${hasValue ? "✓" : ""}</span>`;
    page.intakeRows.appendChild(row);
  }
  const ready = Boolean(intakeValues.applianceType) && Boolean(intakeValues.problemDescription);
  page.intakeSubmit.classList.toggle("hidden", !ready);
}

function setIntakeField(field, value) {
  intakeValues[field] = value;
  renderIntakeRows();
}

async function submitIntake() {
  if (help.isFinished) {
    return;
  }
  const body = {
    applianceType: intakeValues.applianceType,
    problemDescription: intakeValues.problemDescription,
    errorCode: intakeValues.errorCode,
    applianceModel: intakeValues.applianceModel,
    purchaseDate: intakeValues.purchaseDate,
  };
  setStatus("Diagnosing");
  try {
    const response = await fetch(submitUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      throw new Error(`status ${response.status}`);
    }
    const result = await response.json();
    showResult(result.messageForCustomer ?? "Thank you. The details are now in your Repairo WhatsApp chat.");
  } catch {
    showResult("We could not diagnose it here. Our team will continue on your Repairo WhatsApp chat.");
  }
}

const help = {
  liveSession: null,
  liveModel: null,
  resumeHandle: null,
  isReconnecting: false,
  reconnectCount: 0,
  mediaStream: null,
  microphoneContext: null,
  speakerContext: null,
  nextPlaybackTime: 0,
  playingSounds: [],
  pendingMicrophoneSamples: [],
  frameTimer: null,
  helpTimer: null,
  highlight: null,
  isHighlightHiddenByMovement: false,
  steadyFrameCount: 0,
  previousFrameBrightness: null,
  isMuted: false,
  isFinished: false,
  currentCaption: "",
};

const frameCanvas = document.createElement("canvas");
const movementCanvas = document.createElement("canvas");
movementCanvas.width = 16;
movementCanvas.height = 12;

function setStatus(text) {
  page.statusText.textContent = text;
}

function showPanel(panel) {
  for (const candidate of [page.startPanel, page.callPanel, page.resultPanel]) {
    candidate.classList.toggle("hidden", candidate !== panel);
  }
}

function base64FromBytes(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }
  return btoa(binary);
}

function bytesFromBase64(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function pcmBase64FromSamples(samples) {
  const pcm = new Int16Array(samples.length);
  for (let index = 0; index < samples.length; index += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[index]));
    pcm[index] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return base64FromBytes(new Uint8Array(pcm.buffer));
}

function playSpeakerAudio(base64Audio) {
  const pcm = new Int16Array(bytesFromBase64(base64Audio).buffer);
  const samples = new Float32Array(pcm.length);
  for (let index = 0; index < pcm.length; index += 1) {
    samples[index] = pcm[index] / 0x8000;
  }

  const audioBuffer = help.speakerContext.createBuffer(1, samples.length, speakerSampleRate);
  audioBuffer.copyToChannel(samples, 0);
  const sound = help.speakerContext.createBufferSource();
  sound.buffer = audioBuffer;
  sound.connect(help.speakerContext.destination);

  const startTime = Math.max(help.nextPlaybackTime, help.speakerContext.currentTime);
  sound.start(startTime);
  help.nextPlaybackTime = startTime + audioBuffer.duration;
  help.playingSounds.push(sound);
  sound.onended = () => {
    help.playingSounds = help.playingSounds.filter((playing) => playing !== sound);
  };
}

function stopSpeakerAudio() {
  for (const sound of help.playingSounds) {
    sound.stop();
  }
  help.playingSounds = [];
  help.nextPlaybackTime = help.speakerContext.currentTime;
}

const microphoneWorkletCode = `
class MicrophoneCapture extends AudioWorkletProcessor {
  process(inputs) {
    const channel = inputs[0][0];
    if (channel) {
      this.port.postMessage(channel.slice(0));
    }
    return true;
  }
}
registerProcessor("microphone-capture", MicrophoneCapture);
`;

async function startMicrophone() {
  help.microphoneContext = new AudioContext({ sampleRate: microphoneSampleRate });
  const workletUrl = URL.createObjectURL(new Blob([microphoneWorkletCode], { type: "application/javascript" }));
  await help.microphoneContext.audioWorklet.addModule(workletUrl);

  const microphoneSource = help.microphoneContext.createMediaStreamSource(new MediaStream(help.mediaStream.getAudioTracks()));
  const capture = new AudioWorkletNode(help.microphoneContext, "microphone-capture");
  capture.port.onmessage = (event) => sendMicrophoneSamples(event.data);
  microphoneSource.connect(capture);
}

function sendMicrophoneSamples(samples) {
  if (help.isMuted || help.liveSession === null || help.isReconnecting) {
    return;
  }
  help.pendingMicrophoneSamples.push(...samples);
  if (help.pendingMicrophoneSamples.length < microphoneChunkSamples) {
    return;
  }
  const chunk = Float32Array.from(help.pendingMicrophoneSamples);
  help.pendingMicrophoneSamples = [];
  help.liveSession.sendRealtimeInput({ audio: { data: pcmBase64FromSamples(chunk), mimeType: `audio/pcm;rate=${microphoneSampleRate}` } });
}

function averageFrameBrightness() {
  const context = movementCanvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(page.cameraView, 0, 0, movementCanvas.width, movementCanvas.height);
  const pixels = context.getImageData(0, 0, movementCanvas.width, movementCanvas.height).data;
  const brightness = [];
  for (let index = 0; index < pixels.length; index += 4) {
    brightness.push((pixels[index] + pixels[index + 1] + pixels[index + 2]) / 3);
  }
  return brightness;
}

function measureMovement(currentBrightness) {
  if (help.previousFrameBrightness === null) {
    return 0;
  }
  let totalDifference = 0;
  for (let index = 0; index < currentBrightness.length; index += 1) {
    totalDifference += Math.abs(currentBrightness[index] - help.previousFrameBrightness[index]);
  }
  return totalDifference / currentBrightness.length;
}

function askToPointAgain() {
  help.liveSession.sendClientContent({
    turns: [{ role: "user", parts: [{ text: "(The phone moved and the box was hidden. The phone is steady now. Point again if the step is not finished.)" }] }],
    turnComplete: true,
  });
}

function reactToMovement(movement) {
  if (help.highlight === null) {
    return;
  }
  if (movement > movementThreshold) {
    help.isHighlightHiddenByMovement = true;
    help.steadyFrameCount = 0;
    drawHighlight();
    return;
  }
  if (!help.isHighlightHiddenByMovement) {
    return;
  }
  help.steadyFrameCount += 1;
  if (help.steadyFrameCount === steadyFramesBeforeRepointing) {
    askToPointAgain();
  }
}

function sendCameraFrame() {
  const video = page.cameraView;
  if (help.liveSession === null || help.isReconnecting || video.videoWidth === 0) {
    return;
  }

  const currentBrightness = averageFrameBrightness();
  reactToMovement(measureMovement(currentBrightness));
  help.previousFrameBrightness = currentBrightness;

  frameCanvas.width = cameraFrameWidth;
  frameCanvas.height = Math.round((video.videoHeight / video.videoWidth) * cameraFrameWidth);
  frameCanvas.getContext("2d").drawImage(video, 0, 0, frameCanvas.width, frameCanvas.height);
  const jpegBase64 = frameCanvas.toDataURL("image/jpeg", 0.7).split(",")[1];
  help.liveSession.sendRealtimeInput({ video: { data: jpegBase64, mimeType: "image/jpeg" } });
}

function displayedVideoArea() {
  const video = page.cameraView;
  const scale = Math.min(video.clientWidth / video.videoWidth, video.clientHeight / video.videoHeight);
  const width = video.videoWidth * scale;
  const height = video.videoHeight * scale;
  return { left: (video.clientWidth - width) / 2, top: (video.clientHeight - height) / 2, width, height };
}

function drawHighlight() {
  const layer = page.highlightLayer;
  const pixelRatio = window.devicePixelRatio;
  layer.width = layer.clientWidth * pixelRatio;
  layer.height = layer.clientHeight * pixelRatio;
  const context = layer.getContext("2d");
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, layer.clientWidth, layer.clientHeight);

  if (help.highlight === null || help.isHighlightHiddenByMovement || page.cameraView.videoWidth === 0) {
    return;
  }

  const [yMin, xMin, yMax, xMax] = help.highlight.box;
  const area = displayedVideoArea();
  const left = area.left + (xMin / 1000) * area.width;
  const top = area.top + (yMin / 1000) * area.height;
  const width = ((xMax - xMin) / 1000) * area.width;
  const height = ((yMax - yMin) / 1000) * area.height;

  context.lineWidth = 4;
  context.strokeStyle = "#ffb020";
  context.strokeRect(left, top, width, height);
  context.font = "600 15px system-ui, sans-serif";
  const labelWidth = context.measureText(help.highlight.label).width + 16;
  const labelTop = Math.max(0, top - 28);
  context.fillStyle = "#ffb020";
  context.fillRect(left, labelTop, labelWidth, 26);
  context.fillStyle = "#1d1d1b";
  context.fillText(help.highlight.label, left + 8, labelTop + 18);
}

function showHighlight(label, box) {
  help.highlight = { label, box };
  help.isHighlightHiddenByMovement = false;
  help.steadyFrameCount = 0;
  page.stepLabel.textContent = label;
  page.stepLabel.classList.remove("hidden");
  drawHighlight();
}

function clearHighlight() {
  help.highlight = null;
  help.isHighlightHiddenByMovement = false;
  page.stepLabel.classList.add("hidden");
  drawHighlight();
}

function showCaption(text) {
  help.currentCaption = `${help.currentCaption}${text}`.slice(-220);
  page.captions.textContent = help.currentCaption;
}

async function handleToolCall(toolCall) {
  const functionResponses = [];
  let outcome = null;
  let submitIntakeRequested = false;

  for (const call of toolCall.functionCalls) {
    if (call.name === "highlight_area") {
      showHighlight(call.args.label, call.args.box_2d);
    }
    if (call.name === "clear_highlight") {
      clearHighlight();
    }
    if (call.name === "report_repair_outcome") {
      outcome = { isFixed: call.args.is_fixed, whatWasSeen: call.args.what_was_seen };
    }
    if (call.name === "set_field") {
      setIntakeField(call.args.field, call.args.value);
    }
    if (call.name === "submit_issue_details") {
      for (const field of intakeFields) {
        if (call.args[field.key] !== undefined) {
          setIntakeField(field.key, call.args[field.key]);
        }
      }
      submitIntakeRequested = true;
    }
    functionResponses.push({ id: call.id, name: call.name, response: { result: "done" } });
  }

  help.liveSession.sendToolResponse({ functionResponses });

  if (outcome !== null) {
    await finishHelp(outcome.isFixed, outcome.whatWasSeen, closeDelayAfterOutcomeMs);
  }
  if (submitIntakeRequested) {
    await submitIntake();
  }
}

function handleServerMessage(message) {
  if (message.sessionResumptionUpdate?.resumable && message.sessionResumptionUpdate.newHandle) {
    help.resumeHandle = message.sessionResumptionUpdate.newHandle;
  }
  if (message.goAway) {
    reconnectLiveSession();
    return;
  }
  if (message.toolCall) {
    handleToolCall(message.toolCall);
  }

  const serverContent = message.serverContent;
  if (!serverContent) {
    return;
  }
  if (serverContent.interrupted) {
    stopSpeakerAudio();
  }
  for (const part of serverContent.modelTurn?.parts ?? []) {
    if (part.inlineData?.data) {
      playSpeakerAudio(part.inlineData.data);
    }
  }
  if (serverContent.outputTranscription?.text) {
    showCaption(serverContent.outputTranscription.text);
  }
  if (serverContent.turnComplete) {
    help.currentCaption = "";
  }
}

async function requestLiveSessionToken() {
  const response = await fetch(sessionUrl, { method: "POST" });
  if (!response.ok) {
    throw new Error(`Could not start video help (status ${response.status})`);
  }
  return response.json();
}

async function connectLiveSession() {
  const session = await requestLiveSessionToken();
  help.liveModel = session.model;
  const gemini = new GoogleGenAI({ apiKey: session.liveSessionToken, httpOptions: { apiVersion: "v1alpha" } });
  const sessionResumption = help.resumeHandle === null ? {} : { handle: help.resumeHandle };

  help.liveSession = await gemini.live.connect({
    model: help.liveModel,
    config: { sessionResumption },
    callbacks: {
      onmessage: handleServerMessage,
      onerror: () => setStatus("Connection problem"),
      onclose: handleSessionClose,
    },
  });
  help.isReconnecting = false;
  setStatus("Connected");
}

async function reconnectLiveSession() {
  if (help.isFinished || help.isReconnecting) {
    return;
  }
  if (help.resumeHandle === null || help.reconnectCount >= maximumReconnects) {
    showResult("The connection was lost. Please ask for a new link in your Repairo WhatsApp chat.");
    return;
  }
  help.isReconnecting = true;
  help.reconnectCount += 1;
  setStatus("Reconnecting");
  const previousSession = help.liveSession;
  help.liveSession = null;
  previousSession?.close();
  await connectLiveSession();
}

function handleSessionClose() {
  if (help.isFinished || help.isReconnecting) {
    return;
  }
  reconnectLiveSession();
}

function stopEverything() {
  clearInterval(help.frameTimer);
  clearTimeout(help.helpTimer);
  help.liveSession?.close();
  help.liveSession = null;
  for (const track of help.mediaStream?.getTracks() ?? []) {
    track.stop();
  }
  help.microphoneContext?.close();
}

function showResult(text) {
  help.isFinished = true;
  stopEverything();
  page.resultText.textContent = text;
  showPanel(page.resultPanel);
  setStatus("Finished");
}

function resultMessageFor(ticketStatus) {
  if (ticketStatus === "resolved") {
    return "Great, your appliance is working again. A summary is on its way to WhatsApp.";
  }
  if (ticketStatus === "urgent_safety_escalation") {
    return "Please keep the power switched off. Our team will contact you right away.";
  }
  return "A technician visit is being arranged with the right part. The details will come on WhatsApp.";
}

async function finishHelp(isFixed, whatWasSeen, delayBeforeClosingMs) {
  if (help.isFinished) {
    return;
  }
  help.isFinished = true;
  clearHighlight();

  let resultText;
  try {
    const response = await fetch(outcomeUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFixed, whatWasSeen }),
    });
    if (!response.ok) {
      throw new Error(`status ${response.status}`);
    }
    const result = await response.json();
    resultText = resultMessageFor(result.ticketStatus);
  } catch {
    resultText = "We could not save the result here. Our team will contact you on WhatsApp.";
  }

  setTimeout(() => showResult(resultText), delayBeforeClosingMs);
}

function remindToWrapUp() {
  help.liveSession?.sendClientContent({
    turns: [{ role: "user", parts: [{ text: `(${maximumHelpMinutes} minutes have passed. Tell the customer a technician will help, then call report_repair_outcome with is_fixed false.)` }] }],
    turnComplete: true,
  });
}

async function startHelp() {
  page.startButton.disabled = true;
  setStatus("Starting");
  try {
    help.mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment", width: { ideal: 1280 } },
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
  } catch {
    page.startButton.disabled = false;
    setStatus("Camera blocked");
    page.startPanel.querySelector("p").textContent =
      "We need your camera and microphone for video help. Please allow them, or ask for a phone call in your Repairo WhatsApp chat.";
    return;
  }

  page.cameraView.srcObject = help.mediaStream;
  showPanel(page.callPanel);
  if (isIntake) {
    page.intakePanel.classList.remove("hidden");
    renderIntakeRows();
  }
  help.speakerContext = new AudioContext({ sampleRate: speakerSampleRate });
  await startMicrophone();

  try {
    await connectLiveSession();
  } catch (error) {
    showResult(`${error.message}. Please ask for help in your Repairo WhatsApp chat.`);
    return;
  }

  const greeting = isIntake
    ? "(The customer has joined the video call. Greet them, ask them to point the camera at the appliance, and begin gathering the details.)"
    : "(The customer has joined the video help. Greet them and begin.)";
  help.liveSession.sendClientContent({
    turns: [{ role: "user", parts: [{ text: greeting }] }],
    turnComplete: true,
  });
  help.frameTimer = setInterval(sendCameraFrame, cameraFrameIntervalMs);
  help.helpTimer = setTimeout(remindToWrapUp, maximumHelpMinutes * 60 * 1000);
}

page.startButton.addEventListener("click", startHelp);
page.intakeSubmit.addEventListener("click", submitIntake);

page.muteButton.addEventListener("click", () => {
  help.isMuted = !help.isMuted;
  page.muteButton.textContent = help.isMuted ? "Unmute" : "Mute";
});

page.humanButton.addEventListener("click", () => {
  finishHelp(false, "Customer asked to talk to a person during video help", 0);
});

page.endButton.addEventListener("click", () => {
  finishHelp(false, "Customer ended video help before the problem was fixed", 0);
});

window.addEventListener("resize", drawHighlight);
