# Repairo — frictions found and how they were solved

Found from real WhatsApp lead chats, then fixed. All changes are live on the server unless noted.

## The flow (after the fixes)

```
Customer: "AC not cooling"  (+ a photo, optional)
   ├─ Chat path (default): agent reads what was given, asks only the gaps in ONE plain
   │   message, then calls report_issue (model/code/date all optional).
   └─ Video path (option): agent calls start_video_intake and sends the link; the customer
       shows the appliance, Gemini Live reads the model/code/invoice, then submits.

report_issue  ->  one diagnosis (shared by chat and video)
   - fixable_now     -> guided help: text / marked photo / live video / live voice call
                        -> "Did it fix it?" -> rate, or try another mode / technician
   - needs_technician
        - has date    -> free or paid visit -> confirm_visit_booking (day + slot)
        - no date     -> need_purchase_date -> ask the invoice only now -> book
   - dangerous       -> switch off + human
```

## Frictions removed

| Friction (from real chats) | Cause | Fix |
|---|---|---|
| Invoice + model + date demanded before any help | `report_issue` required fields | model/code/date now optional |
| Server rejected (400) without full fields | required fields | diagnoses from appliance + problem |
| Invoice asked even for a quick fix | collect-before-act | invoice asked only when a visit is needed (`need_purchase_date`) |
| Asked one field per message | instructions | one bulleted message, read-then-ask |
| "error code" jargon the customer didn't know | instructions | plain words: "a code or letters on the screen, like E4 — if none, fine" |
| Re-asked info already given | instructions | reads everything first, asks only gaps |
| Video help blocked behind paperwork | the gate | help given directly; video is an option, not a toll |
| Typing hard fields (model, code) | no alternative | Gemini Live intake reads them off the camera |
| Clung to a stale/old ticket | no rule | existing-ticket rule: continue / new / ask |

## Guided help modes (all from the one fixable diagnosis)

- **Text** — steps in the customer's language.
- **Marked photo** — their photo with the fix boxed (`markedImageUrl`).
- **Live video** — Gemini Live, sees the camera and highlights (`videoHelpUrl`).
- **Live voice call** — the Kipps Voice Agent rings and guides by voice, no technician (`start_guided_repair_call`).

The customer picks; after each try the agent asks "Did it fix it?"; after two failed tries it books a technician or hands to a person.

## Existing-ticket handling

The contact stores the last ticket (`ticket_id`, `ticket_status`). On a new message the agent now:
- continues the ticket if it's the same ongoing problem (or re-reports if a resolved fault came back, so a repeat fault is flagged),
- starts a fresh `report_issue` for a different problem (which replaces the old ticket in the contact),
- asks when unsure — and never just repeats the old ticket number.

## Known gaps / notes

- **Live voice call dialing:** the Voice Agent exists and outbound calls work, but triggering a call from a chat diagnosis needs the Kipps outbound-call mechanism wired (direct-API path). The instruction and `start_guided_repair_call` route exist; the dial trigger is the remaining piece.
- **Booking slots** are coarse (morning / afternoon / evening), not exact times.
- **Gemini Live intake** does not capture a still for the marked photo; marked photos come from a photo sent in chat.
