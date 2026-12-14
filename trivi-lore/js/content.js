/* =====================================================================
   TRIVI LORE — CHAPTER 1: THE AWAKENING · CONTENT FILE
   Every line of text the player reads lives here, so wording can be
   approved or edited without touching code.
   [CANON] = from the YouTube trailer. Everything else follows the
   approved Chapter 1 proposal (Draft 1, 14 Dec 2026).
   ===================================================================== */

export const C = {
  chapter: { file: "RECOVERED FILE 001", title: "CHAPTER 1", subtitle: "THE AWAKENING" },
  links: { channel: "https://www.youtube.com/@titanfamilyofficial", trailer: "https://www.youtube.com/watch?v=H_jZiaQhll4" },

  // One short, factual line per object (labels, not narration).
  examine: {
    clock: "Wall clock. The second hand is moving backwards.",
    clockStopped: "Wall clock. Stopped at 5:58.",
    symbol: "Painted by hand. A clock face. It looks wrong.",
    door: "Heavy steel door. Locked. The keycard reader glows red.",
    doorKnock: "You knock. Nothing knocks back.",
    reader: "Keycard reader. No card.",
    camcorder: "An old camcorder, bolted high in the corner. REC.",
    pa: "Ceiling speaker. A faint hiss.",
    window: "Dark glass. You can see the room, and yourself.",
    windowAfter: "The glass is darker now. Something red behind it.",
    chair: "Office chair. Turned away from the desk.",
    lamp: "Desk lamp. The bulb is dead.",
    crtNoKey: "Amber screen. STANDBY. A keyswitch below it, labelled TERM-B. No key.",
    crtKey: "You turn the key. The terminal wakes.",
    drawer: "A drawer with a small clock-face dial set into it.",
    drawerOpen: "The drawer is empty now.",
    serviceDoor: "A narrow door, flush with the wall. It was not there before. Or you missed it.",
    galleryChair: "A chair facing the glass.",
    monitor: "A monitor. It shows Room B.",
    galleryWindow: "Room B, through the glass. The floor is empty. Only papers.",
    farAway: "Too far away.",
  },

  // ---------- documents ----------
  docs: {
    notice: {
      title: "INCIDENT NOTICE",
      kind: "burned",
      lines: [
        "OBS-B · INCIDENT NOTICE · 25.08.2020",
        "",
        "03:12  Power loss in Observation Room B. Room camera continued recording.",
        "04:31  Intake terminal restored. Intake record opened. Subject: unknown.",
        "05:58  Terminal displayed a recording date that has not occurred.",
        "",
        "During the outage the subject marked the west wall. The mark matches the setting of the desk drawer lock.",
        "Gallery staff confirm the mark reads correctly from their side of the glass only.",
        "",
        "All staff are to disregard ███████████",
      ],
      burned: "[the rest of the page is burned]",
    },
    maintenance: {
      title: "MAINTENANCE REQUEST",
      lines: ["MAINTENANCE REQUEST · OBS-B", "", "Item: ceiling fixture A (west).", "Fault: flickering, intermittent.", "Priority: low.", "Status: PENDING", "", "Note: occupants report the flicker is worse at night."],
    },
    checklist: {
      title: "EQUIPMENT CHECKLIST",
      lines: ["EQUIPMENT CHECKLIST · OBS-B", "", "Camera B ............ RECORDING  ✓", "Terminal B .......... STANDBY    ✓", "PA speaker .......... OK         ✓", "Exit door ........... LOCKED     ✓", "", "TERM-B key: secured in desk (time lock)."],
    },
    visitors: {
      title: "VISITOR LOG",
      lines: ["VISITOR LOG · OBS-B", "", "DATE        NAME              IN      OUT", "25.08.2020  —                 —       —", "", "No visitors recorded."],
    },
    blank: { title: "BLANK FORM", lines: ["INTAKE FORM · OBS-B", "", "Name: ____________________", "Arrived: ____________________", "Reason: ____________________", "", "(unfilled)"] },
    polaroid: { title: "POLAROID", caption: "AUG.26.2020" },
    key: { title: "KEY · TERM-B", lines: ["A small steel key on a paper tag.", "", "TERM-B"] },
    clipboard: {
      title: "OBSERVATION LOG",
      lines: ["OBSERVATION LOG · ROOM B · 25.08.2020", "", "03:12  Lights out. Camera running.", "04:31  Terminal back. Intake record opened.", "05:58  Terminal shows tomorrow's date.", "06:00  PA: disregard recordings.", "06:14  Subject on floor. No movement.", "", "____  ________________________________"],
    },
  },

  // ---------- time lock ----------
  lock: { answer: { h: 5, m: 58 }, wrong: "A dull click. The dial springs back.", right: "Click. The drawer slides open." },

  // ---------- terminal (Scene 4) ----------
  terminal: {
    boot: ["TERM-B  ·  INTAKE TERMINAL", "MEMORY CHECK ............ OK", "CAMERA B LINK ........... OK", "LAST SESSION: 25.08.2020 05:58", ""],
    files: [
      { id: "intake", name: "INTAKE_OBS-B.REC", lines: ["INTAKE RECORD", "", "FILE      001 / OBS-B", "SUBJECT   UNKNOWN", "STATUS    PRESENT", "", "LOCATION  ROOM B"] },
      { id: "tape", name: "RECOVERED_FILE_001.VHS", tape: true },
      { id: "pa", name: "PA_NOTICE.TXT", lines: ["PA BROADCAST SCHEDULE", "", "\"Attention, personnel.\"", "\"Please disregard any recordings you may find.\"", "", "Repeat: nightly, 06:00.", "Until further notice."] },
      { id: "camlog", name: "CAM-B.LOG", camlog: true },
      { id: "dat", name: "▒▒▒▒.DAT", corrupt: true, lines: ["ACCESS LEVEL INSUFFICIENT."] },
    ],
    camlog: [
      "25.08.2020 03:12  REC START",
      "25.08.2020 03:12  POWER LOSS · REC CONTINUES",
      "25.08.2020 05:58  FRAME DATE ERROR",
      "26.08.2020 06:14  MOTION: FLOOR",
      "26.08.2020 06:14  MOTION: NONE",
    ],
    camlogLive: "MOTION: DESK",
  },

  // ---------- tape captions [CANON] ----------
  tape: {
    title: "RECOVERED FILE: 001",
    intake: ["FILE 001  /  OBS-B", "INTAKE RECORD", "SUBJECT: UNKNOWN", "STATUS:  ----"],
    tomorrow: ["RECORDING DATE:", "TOMORROW"],
    endCard: ["YOU WERE NOT SUPPOSED", "TO FIND THIS."],
    pa1: "[PA] Attention, personnel...",
    pa2: "[PA] Please disregard any recordings you may find.",
    extraDate: "AUG.26.2020",
  },

  // ---------- ending ----------
  ending: {
    monitor: ["RECORDING DATE:", "TOMORROW"],
    complete: "CHAPTER 1 COMPLETE",
    next: "RECOVERED FILE 002",
    locked: "LOCKED",
    stamp: "RECORDING DATE:",
  },

  hints: {
    desktop: "CLICK TO LOOK AROUND · WASD TO MOVE · E TO EXAMINE",
    touch: "LEFT STICK TO MOVE · DRAG TO LOOK · TAP TO EXAMINE",
    evidence: "TAB · EVIDENCE",
  },
};
