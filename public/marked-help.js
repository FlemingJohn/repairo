const linkToken = window.location.pathname.split("/")[2];
const dataUrl = `/marked-help/${linkToken}/data`;
const fixedReply = "Photo help fixed it";
const notFixedReply = "Photo help did not fix it";

const page = {
  progressText: document.getElementById("progress-text"),
  progressBar: document.getElementById("progress-bar"),
  loadingPanel: document.getElementById("loading-panel"),
  stepPanel: document.getElementById("step-panel"),
  donePanel: document.getElementById("done-panel"),
  errorPanel: document.getElementById("error-panel"),
  errorText: document.getElementById("error-text"),
  stepPhoto: document.getElementById("step-photo"),
  stepNumber: document.getElementById("step-number"),
  stepLabel: document.getElementById("step-label"),
  stepInstruction: document.getElementById("step-instruction"),
  notInPhoto: document.getElementById("not-in-photo"),
  backButton: document.getElementById("back-button"),
  nextButton: document.getElementById("next-button"),
  fixedLink: document.getElementById("fixed-link"),
  notFixedLink: document.getElementById("not-fixed-link"),
  restartButton: document.getElementById("restart-button"),
};

const help = { steps: [], whatsappNumber: "", stepIndex: 0 };

function stepImageUrl(stepNumber) {
  return `/marked-help/${linkToken}/steps/${stepNumber}`;
}

function whatsappLink(reply) {
  return `https://wa.me/${help.whatsappNumber}?text=${encodeURIComponent(reply)}`;
}

function showPanel(panelToShow) {
  for (const panel of [page.loadingPanel, page.stepPanel, page.donePanel, page.errorPanel]) {
    panel.classList.toggle("hidden", panel !== panelToShow);
  }
}

function renderProgress(reachedCount) {
  page.progressBar.replaceChildren(
    ...help.steps.map((step, index) => {
      const segment = document.createElement("span");
      segment.classList.toggle("reached", index < reachedCount);
      return segment;
    }),
  );
}

function preloadStepImage(stepIndex) {
  const step = help.steps[stepIndex];
  if (step !== undefined) {
    new Image().src = stepImageUrl(step.number);
  }
}

function renderStep() {
  const step = help.steps[help.stepIndex];
  const isLastStep = help.stepIndex === help.steps.length - 1;
  page.stepPhoto.src = stepImageUrl(step.number);
  page.stepNumber.textContent = `Step ${step.number} of ${help.steps.length}`;
  page.stepLabel.textContent = step.label;
  page.stepInstruction.textContent = step.instruction;
  page.notInPhoto.classList.toggle("hidden", step.isMarked);
  page.backButton.disabled = help.stepIndex === 0;
  page.backButton.classList.toggle("hidden", help.stepIndex === 0);
  page.nextButton.textContent = isLastStep ? "Done" : "Done, next step";
  page.progressText.textContent = `${step.number} of ${help.steps.length}`;
  renderProgress(help.stepIndex + 1);
  showPanel(page.stepPanel);
  preloadStepImage(help.stepIndex + 1);
}

function showDone() {
  page.progressText.textContent = "All steps done";
  renderProgress(help.steps.length);
  showPanel(page.donePanel);
}

function showError(message) {
  page.progressText.textContent = "";
  page.errorText.textContent = message;
  showPanel(page.errorPanel);
}

function openFromAddress() {
  const address = window.location.hash;
  if (address === "#done") {
    showDone();
    return;
  }
  const requestedStep = Number(address.replace("#step=", ""));
  const isValidStep = address.startsWith("#step=") && requestedStep >= 1 && requestedStep <= help.steps.length;
  help.stepIndex = isValidStep ? requestedStep - 1 : 0;
  renderStep();
}

function showLoading() {
  page.progressText.textContent = "Marking your photo";
  showPanel(page.loadingPanel);
}

async function startHelp() {
  showLoading();
  const response = await fetch(dataUrl);
  if (response.status === 410) {
    showError("This photo help link has expired. Please send your photo again in your Repairo WhatsApp chat.");
    return;
  }
  if (!response.ok) {
    showError("We could not mark your photo this time. Go back to WhatsApp and choose step-by-step text or live video help.");
    return;
  }
  const data = await response.json();
  help.steps = data.steps;
  help.whatsappNumber = data.whatsappNumber;
  page.fixedLink.href = whatsappLink(fixedReply);
  page.notFixedLink.href = whatsappLink(notFixedReply);
  openFromAddress();
}

page.nextButton.addEventListener("click", () => {
  if (help.stepIndex === help.steps.length - 1) {
    showDone();
    return;
  }
  help.stepIndex += 1;
  renderStep();
  window.scrollTo(0, 0);
});

page.backButton.addEventListener("click", () => {
  help.stepIndex -= 1;
  renderStep();
  window.scrollTo(0, 0);
});

page.restartButton.addEventListener("click", () => {
  help.stepIndex = 0;
  renderStep();
});

startHelp();
