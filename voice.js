(() => {
"use strict";
const qp = new URLSearchParams(location.search);
const store = { get: k => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
if (qp.get("api")) store.set("sugam.api", qp.get("api"));
const fromPage = window.SUGAM_API && !/PASTE/i.test(window.SUGAM_API) ? window.SUGAM_API : "";
const API = (fromPage || store.get("sugam.api")).replace(/\/$/, "");
const HAS_API = !!API;
const $ = s => document.querySelector(s);
const LC = { kn: "kn-IN", en: "en-IN" };
const CL = window.SUGAM_CLIPS || { kn: {}, en: {} };
let lang = "kn", ac, player, stream, running = false, checking = false;
let REC_ON = store.get("sugam.rec") !== "0"; /* recorded clips on unless the user turned them off */

/* ---------- the recorded script (every line the assistant says) ---------- */
const LINES = {"kn": {"1": "SUGAM ಗೆ ಸ್ವಾಗತ. ಕನ್ನಡದಲ್ಲಿ ಮುಂದುವರಿಯಲು ಕನ್ನಡ ಎಂದು ಹೇಳಿ.", "2": "ನಿಮ್ಮ ಯಾವುದೇ ಮನವಿ ಬಾಕಿ ಇಲ್ಲ.", "3": "ನಿಮ್ಮ ಒಂದು ಮನವಿ ಬಾಕಿ ಇದೆ. ಬ್ಯಾಂಕ್‌ನಿಂದ ಇನ್ನೂ ಉತ್ತರ ಬಂದಿಲ್ಲ.", "4": "ಬ್ಯಾಂಕ್:", "5": "ಕೆನರಾ ಬ್ಯಾಂಕ್", "6": "ಕರ್ನಾಟಕ ಬ್ಯಾಂಕ್", "7": "ಎಸ್‌ಬಿಐ", "8": "ನಿಮ್ಮ ಬ್ಯಾಂಕ್", "9": "30 ದಿನಗಳಾದರೂ ಉತ್ತರ ಬಂದಿಲ್ಲ. ಬ್ಯಾಂಕ್‌ಗೆ ಜ್ಞಾಪನೆ ಕಳುಹಿಸಲು ಜ್ಞಾಪನೆ ಎಂದು ಹೇಳಿ. ಹೊಸ ತೊಂದರೆಗೆ ಹೊಸದು ಎಂದು ಹೇಳಿ.", "10": "ಬ್ಯಾಂಕ್‌ಗೆ ಜ್ಞಾಪನೆ ಕಳುಹಿಸಲಾಗಿದೆ. ಅನುಸರಣಾ ಪತ್ರ ಮತ್ತು ಆರ್‌ಬಿಐ ದೂರಿನ ಸಾರಾಂಶ ಸಿದ್ಧವಾಗಿದೆ. ಶಾಖೆಗೆ ಭೇಟಿ ನೀಡಿ, ಅಥವಾ ಆರ್‌ಬಿಐಗೆ ದೂರು ನೀಡಿ.", "11": "ನಿಮಗೆ ಏನು ತೊಂದರೆಯಾಗಿದೆ? ಬೀಪ್ ನಂತರ ಮಾತನಾಡಿ.", "12": "ಕ್ಷಮಿಸಿ, ನನಗೆ ಅರ್ಥವಾಗಲಿಲ್ಲ. ಉದಾಹರಣೆಗೆ, ಲೈವ್ ಫೋಟೋ ಅಥವಾ ಸಹಿ ಎಂದು ಹೇಳಿ.", "13": "ನನಗೆ ಅರ್ಥವಾದದ್ದು. ತೊಂದರೆ:", "14": "ಲೈವ್ ಫೋಟೋ ಹಂತ", "15": "ಸಹಿ ಹಂತ", "16": "ಸರಿಯೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ.", "17": "ಇದು ಮಾಹಿತಿ ಮಾತ್ರ, ಕಾನೂನು ಸಲಹೆಯಲ್ಲ.", "18": "ಯಾವ ಬ್ಯಾಂಕ್? ಕೆನರಾ ಬ್ಯಾಂಕ್, ಕರ್ನಾಟಕ ಬ್ಯಾಂಕ್, ಅಥವಾ ಎಸ್‌ಬಿಐ ಎಂದು ಹೇಳಿ.", "19": "ನಿಮ್ಮ ಪತ್ರ ಸಿದ್ಧ. ಅದರಲ್ಲಿ ಹೀಗಿದೆ: ನಾನು ಅಂಗವೈಕಲ್ಯ ಹೊಂದಿರುವ ಗ್ರಾಹಕ. ನಿಮ್ಮ ಕೆವೈಸಿಯಲ್ಲಿನ", "20": "ಲೈವ್ ಫೋಟೋ ಹಂತವನ್ನು", "21": "ಸಹಿ ಹಂತವನ್ನು", "22": "ನನಗೆ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ. ಪ್ರವೇಶಸಾಧ್ಯ ಪರ್ಯಾಯವನ್ನು ನೀಡಿ ಮತ್ತು ಲಿಖಿತವಾಗಿ ಉತ್ತರಿಸಿ. ಕಳುಹಿಸಲು ಕಳುಹಿಸಿ ಎಂದು ಹೇಳಿ, ರದ್ದು ಮಾಡಲು ರದ್ದು ಎಂದು ಹೇಳಿ.", "23": "ಕಳುಹಿಸಲಾಗಿದೆ. ಉಲ್ಲೇಖ ಸಂಖ್ಯೆ ಪರದೆಯ ಮೇಲಿದೆ. 30 ದಿನಗಳಲ್ಲಿ ಉತ್ತರ ಬರದಿದ್ದರೆ ನಾನು ಬ್ಯಾಂಕ್‌ಗೆ ಜ್ಞಾಪನೆ ಕಳುಹಿಸಿ ನಿಮಗೆ ತಿಳಿಸುತ್ತೇನೆ.", "24": "ರದ್ದು ಮಾಡಲಾಗಿದೆ.", "25": "ನನಗೆ ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ.", "26": "ನೀವು ಹೌದು, ಇಲ್ಲ, ಮತ್ತೆ, ಅಥವಾ ರದ್ದು ಎಂದು ಹೇಳಬಹುದು.", "27": "ಮತ್ತೆ ಪ್ರಾರಂಭಿಸಲು ಪರದೆಯನ್ನು ಒತ್ತಿ."}, "en": {"1": "To continue in English, say English.", "2": "You have no open requests.", "3": "You have one open request. The bank has not replied yet.", "4": "Bank:", "5": "Canara Bank", "6": "Karnataka Bank", "7": "SBI", "8": "Your bank", "9": "It has been 30 days with no reply. Say reminder to remind the bank and prepare your RBI complaint. Say new for a new problem.", "10": "A reminder has been sent to the bank. Your follow-up letter and RBI complaint summary are ready. Visit your branch, or file with the RBI.", "11": "What is stopping you? Speak after the beep.", "12": "Sorry, I did not understand. For example, say live photo or signature.", "13": "I understood. The problem is the", "14": "live photo step", "15": "signature step", "16": "Is that right? Say yes or no.", "17": "This is information, not legal advice.", "18": "Which bank? Say Canara Bank, Karnataka Bank, or SBI.", "19": "Your letter is ready. It says: I am a customer with a disability. I cannot complete the", "20": "in your KYC. Please give an accessible alternative and reply in writing. Say send to send it, or cancel.", "21": "Sent. Your reference is on the screen. If there is no reply in 30 days, I will remind the bank and tell you.", "22": "Cancelled.", "23": "I did not hear you. Please say it again.", "24": "You can say yes, no, repeat, or cancel.", "25": "Tap the screen to start again."}};
const MAP = {
 kn: { none:[2], open:[3], overdue:[9], reminded:[10], ask:[11], askAgain:[12], confirm:s=>[13,s==="photo"?14:15,16], legal:[17], askBank:[18], letter:s=>[19,s==="photo"?20:21,22], sent:[23], cancelled:[24], nohear:[25], help:[26], done:[27] },
 en: { none:[2], open:[3], overdue:[9], reminded:[10], ask:[11], askAgain:[12], confirm:s=>[13,s==="photo"?14:15,16], legal:[17], askBank:[18], letter:s=>[19,s==="photo"?14:15,20], sent:[21], cancelled:[22], nohear:[23], help:[24], done:[25] }
};
const RIGHTS = {
 kn: s => `ಡಿಜಿಟಲ್ ಪ್ರವೇಶ ಜೀವಿಸುವ ಹಕ್ಕಿನ ಭಾಗ ಎಂದು ಸುಪ್ರೀಂ ಕೋರ್ಟ್ 30 ಏಪ್ರಿಲ್ 2025ರಂದು ತೀರ್ಪು ನೀಡಿದೆ. 14 ಆಗಸ್ಟ್ 2025ರಂದು ಆರ್‌ಬಿಐ ಬ್ಯಾಂಕ್‌ಗಳಿಗೆ ಇದನ್ನು ಪಾಲಿಸಲು ನಿರ್ದೇಶನ ನೀಡಿದೆ. ${s==="photo"?"ಲೈವ್ ಫೋಟೋ ಹಂತ":"ಸಹಿ ಹಂತ"}ವನ್ನು ಪೂರ್ಣಗೊಳಿಸಲು ಪ್ರವೇಶಸಾಧ್ಯ ಪರ್ಯಾಯವನ್ನು ನಿಮ್ಮ ಬ್ಯಾಂಕ್‌ನಿಂದ ಕೇಳಬಹುದು.`,
 en: s => `The Supreme Court held on 30 April 2025 that digital access is part of the right to life. RBI directed banks to comply on 14 August 2025. You can ask your bank for an accessible way to complete the ${s==="photo"?"live photo step":"signature step"}.`
};
/* a prompt is a list of parts; a part has recorded line numbers (ids) and/or plain text for the cloud voice */
const P = (k, s) => { const m = MAP[lang][k], ids = typeof m === "function" ? m(s) : m; return [{ ids, text: ids.map(n => LINES[lang][n]).join(" ") }]; };
const cat = (...ps) => ps.flat();
const promptText = p => p.map(x => x.text).join(" ");

/* ---------- INTENTS-START ---------- */
const YES = /(ಹೌದು|ಹೂಂ|ಸರಿ|ಓಕೆ|\byes\b|\byeah\b|\byep\b|correct|\bright\b|\bok\b|okay)/i;
const NO = /(ಇಲ್ಲ|ಬೇಡ|ಅಲ್ಲ|ಯಲ್ಲ|\bno\b|nope|wrong)/i;
const PHOTO = /(ಫೋಟೋ|ಫೋಟೊ|ಸೆಲ್ಫಿ|ಚಿತ್ರ|ಕಣ್ಣು|ಕಣ್ಣ|ಬ್ಲಿಂಕ್|ಕ್ಯಾಮೆರಾ|photo|selfie|live|blink|camera|picture|face)/i;
const SIG = /(ಸಹಿ|ಸೈನ್|\bsign|signature)/i;
const SEND = /(ಕಳುಹಿಸಿ|ಕಳಿಸಿ|ಕಳುಹಿಸು|\bsend\b|ಹೌದು|\byes\b)/i;
const CANCEL = /(ರದ್ದು|ಕ್ಯಾನ್ಸಲ್|cancel|\bstop\b|ಬೇಡ|\bno\b)/i;
const REMIND = /(ಜ್ಞಾಪನೆ|ನೆನಪು|remind)/i;
const NEWP = /(ಹೊಸ|\bnew\b)/i;
const REPEAT = /(ಮತ್ತೆ|ಪುನಃ|ಪುನ|repeat|\bagain\b)/i;
const HELP = /(ಸಹಾಯ|\bhelp\b)/i;
const ENGLISH = /(english|ಇಂಗ್ಲಿಷ್|ಇಂಗ್ಲೀಷ್|ಇಂಗ್ಲಿಶ್)/i;
const parseYN = h => NO.test(h) ? false : YES.test(h) ? true : null;
const parseStep = h => SIG.test(h) ? "sig" : PHOTO.test(h) ? "photo" : null;
const parseBank = h => /(ಕೆನರಾ|canara)/i.test(h) ? "canara" : /(ಕರ್ನಾಟಕ|karnataka)/i.test(h) ? "kbl" : /(ಎಸ್\u200c?ಬಿ\u200c?ಐ|\bsbi\b|state bank|ಸ್ಟೇಟ್)/i.test(h) ? "sbi" : /(ಬೇರೆ|other|any)/i.test(h) ? "other" : null;
const parseSend = h => CANCEL.test(h) ? "cancel" : SEND.test(h) ? "send" : null;
const parseOverdue = h => REMIND.test(h) ? "r" : NEWP.test(h) ? "n" : null;

const SKIP = /(skip|\bskip\b|ಬಿಟ್ಟು|ಬಿಡಿ|ಸ್ಕಿಪ್|ಬೇಡವಿಲ್ಲ)/i;
const CHANGE = /(change|\bchange\b|ಬದಲಾಯಿಸಿ|ತಿದ್ದು|ಸರಿಪಡಿಸಿ|correct|fixಪ್ಡೇಟ್)/i;
const GOBACK = /(go back|\bback\b|ಹಿಂದೆ|ಹಿಂದಕ್ಕೆ|previous|ಹಿಂದಿನ|ಮರಳಿ)/i;
const FORM_ACCOUNT = /(account opening|account open|ಖಾತೆ ತೆರೆ|ಖಾತೆ ತೆರೆಯುವ|opening form|ಹೊಸ ಖಾತೆ)/i;
const FORM_KYC = /(kyc update|kyc|ಕೆವೈಸಿ|ಕೆ ವೈ ಸಿ|update form|ನವೀಕರಣ)/i;
/* ---------- INTENTS-END ---------- */

/* ---------- screen ---------- */
const ui = (k, d) => { try { if (window.SUGAM_UI) window.SUGAM_UI(k, Object.assign({ lang }, d || {})); } catch (e) { console.warn(e); } };
function setState(s, label) { const o = $("#orb"); if (o) o.dataset.state = s; $("#state").textContent = label || ""; }
function log(who, text) {
  const me = who !== "SUGAM", li = document.createElement("li"); li.className = (me ? "me msg user" : "bot msg latest");
  if (!me) { const d = document.createElement("span"); d.className = "dot"; d.setAttribute("aria-hidden", "true"); d.textContent = "S"; li.append(d); }
  const p = document.createElement("p"); p.className = "bub";
  const b = document.createElement("b"); b.className = "lbl"; b.textContent = me ? "ನೀವು · You" : "SUGAM";
  const sr = document.createElement("span"); sr.className = "sr-only"; sr.textContent = ": ";
  const t = document.createElement("span"); t.className = "txt"; t.textContent = text;
  t.lang = /[\u0C80-\u0CFF]/.test(text) ? "kn" : "en";
  b.append(sr); p.append(b, t); li.append(p);
  const ol = $("#log"); if (!me) ol.querySelectorAll("li.latest").forEach(x => x.classList.remove("latest"));
  ol.append(li); while (ol.children.length > 8) ol.firstChild.remove();
  li.scrollIntoView({ block: "nearest" });
}

/* ---------- speaking ---------- */
const cache = new Map();
function play(src) { return new Promise((res, rej) => { player.onended = res; player.onerror = () => rej(new Error("audio")); player.src = src; player.play().catch(rej); }); }
async function ttsSrc(text, l) {
  const k = l + "|" + text; if (cache.has(k)) return cache.get(k);
  const r = await fetch(API + "/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, lang: LC[l] }) });
  if (!r.ok) throw new Error("tts " + r.status);
  const j = await r.json(); const b64 = (j.audios || []).join("");
  if (!b64) throw new Error("empty audio");
  const src = "data:audio/wav;base64," + b64; cache.set(k, src); return src;
}
function browserSay(text, l) {
  return new Promise(res => {
    try {
      const v = speechSynthesis.getVoices().find(x => x.lang.replace("_", "-").toLowerCase() === LC[l].toLowerCase());
      if (!v) return setTimeout(res, Math.min(9000, 700 + text.length * 45));
      const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = LC[l]; u.onend = res; u.onerror = res; speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) { setTimeout(res, 2500); }
  });
}
const clipsReady = (ids, l) => REC_ON && ids && ids.every(n => CL[l] && CL[l][n]);
async function speakPart(part, l) {
  if (clipsReady(part.ids, l)) { try { for (const n of part.ids) await play(CL[l][n]); return; } catch (e) { console.warn(e); } }
  if (HAS_API) { try { await play(await ttsSrc(part.text, l)); return; } catch (e) { console.warn(e); } }
  await browserSay(part.text, l);
}
async function speak(prompt, l = lang) {
  const parts = typeof prompt === "string" ? [{ text: prompt }] : prompt;
  log("SUGAM", promptText(parts)); setState("speaking", l === "kn" ? "ಮಾತನಾಡುತ್ತಿದೆ…" : "Speaking…");
  for (const p of parts) await speakPart(p, l);
}

/* ---------- listening ---------- */
function beep(f = 880, ms = 140) {
  const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = 0.15; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + ms / 1000);
  return new Promise(r => setTimeout(r, ms + 80));
}
async function getStream() { if (stream && stream.active) return stream; stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); return stream; }
async function record({ startWait = 8000, maxMs = 22000, silenceMs = 1600 } = {}) {
  const s = await getStream(), rec = new MediaRecorder(s), chunks = [];
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  const src = ac.createMediaStreamSource(s), an = ac.createAnalyser(); an.fftSize = 1024; src.connect(an);
  const buf = new Uint8Array(an.fftSize); let spoke = false; const t0 = performance.now(); let last = t0;
  rec.start();
  await new Promise(res => {
    const tick = () => {
      an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128));
      const now = performance.now(); if (m > 12) { spoke = true; last = now; }
      if ((spoke && now - last > silenceMs) || (!spoke && now - t0 > startWait) || now - t0 > maxMs) return res();
      setTimeout(tick, 60);
    }; tick();
  });
  const stopped = new Promise(r => rec.onstop = r); rec.stop(); await stopped; src.disconnect();
  return { blob: new Blob(chunks, { type: rec.mimeType || "audio/webm" }), spoke };
}
async function stt(blob, l) {
  const ext = /mp4/.test(blob.type) ? "mp4" : /ogg/.test(blob.type) ? "ogg" : "webm";
  const fd = new FormData(); fd.append("file", blob, "speech." + ext); fd.append("lang", l === "unknown" ? "unknown" : LC[l]);
  const r = await fetch(API + "/stt", { method: "POST", body: fd });
  if (!r.ok) throw new Error("stt " + r.status);
  const j = await r.json(); return (j.transcript || "").trim();
}
function browserHear(l) {
  return new Promise(res => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return res("");
    const r = new SR();
    r.lang = l === "en" ? "en-IN" : "kn-IN";
    r.continuous = false;
    r.interimResults = true;
    r.maxAlternatives = 1;
    let finalTranscript = "";
    let lastInterim = "";
    r.onresult = e => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript || "";
        if (e.results[i].isFinal) {
          finalTranscript += (finalTranscript && !/[\s]$/.test(finalTranscript) ? " " : "") + t;
        } else {
          interim += t;
        }
      }
      if (interim) lastInterim = interim;
    };
    r.onerror = () => res((finalTranscript || lastInterim || "").trim());
    r.onend = () => res((finalTranscript || lastInterim || "").trim());
    try {
      r.start();
      // Allow longer multi-word answers (phone, address, email, dates)
      setTimeout(() => { try { r.stop(); } catch (e) {} }, 16000);
    } catch (e) { res(""); }
  });
}
async function hear(l = lang) {
  await beep(); setState("listening", lang === "kn" ? "ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ…" : "Listening…");
  let text = "";
  if (HAS_API) {
    try { const { blob, spoke } = await record(); if (!spoke) return ""; setState("thinking", "…"); text = await stt(blob, l); }
    catch (e) { console.warn(e); text = await browserHear(l); }
  } else text = await browserHear(l);
  if (text) log("You", text);
  return text;
}


/* ---------- voice-assisted bank form filling ---------- */
const FORMS = {
  account_open: {
    id: "account_open",
    name: { kn: "ಖಾತೆ ತೆರೆಯುವ ಅರ್ಜಿ", en: "Account Opening Form" },
    desc: {
      kn: "ಈ ಅರ್ಜಿಯಲ್ಲಿ ನಿಮ್ಮ ಹೆಸರು, ಜನ್ಮ ದಿನಾಂಕ, ಮೊಬೈಲ್, ವಿಳಾಸ ಮತ್ತು ಖಾತೆ ಪ್ರಕಾರ ಬೇಕು. ಪಿನ್, ಒಟಿಪಿ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ಕೇಳಲಾಗುವುದಿಲ್ಲ.",
      en: "This form needs your name, date of birth, mobile number, address and account type. We will never ask for PIN, OTP or password."
    },
    fields: [
      { id: "full_name", required: true,
        label: { kn: "ಪೂರ್ಣ ಹೆಸರು", en: "Full name" },
        explain: { kn: "ಆಧಾರ್ ಅಥವಾ ಪ್ಯಾನ್ ಕಾರ್ಡ್‌ನಲ್ಲಿರುವಂತೆ ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರನ್ನು ಹೇಳಿ.", en: "Say your full name exactly as on your Aadhaar or PAN card." } },
      { id: "dob", required: true,
        label: { kn: "ಜನ್ಮ ದಿನಾಂಕ", en: "Date of birth" },
        explain: { kn: "ದಿನ, ತಿಂಗಳು, ವರ್ಷ ಹೇಳಿ. ಉದಾಹರಣೆ: ಹದಿನೈದು ಜನವರಿ ಸಾವಿರದ ಒಂಬತ್ತು ನೂರ ತೊಂಬತ್ತು.", en: "Say the day, month and year. For example: fifteenth January nineteen ninety." } },
      { id: "mobile", required: true,
        label: { kn: "ಮೊಬೈಲ್ ಸಂಖ್ಯೆ", en: "Mobile number" },
        explain: { kn: "ಹತ್ತು ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ಹೇಳಿ.", en: "Say your ten-digit mobile number." } },
      { id: "address", required: true,
        label: { kn: "ವಿಳಾಸ", en: "Address" },
        explain: { kn: "ನಿಮ್ಮ ಪೂರ್ಣ ವಿಳಾಸವನ್ನು ಹೇಳಿ: ಮನೆ ಸಂಖ್ಯೆ, ರಸ್ತೆ, ಪ್ರದೇಶ, ನಗರ ಮತ್ತು ಪಿನ್‌ಕೋಡ್.", en: "Say your full address: house number, street, area, city and PIN code." } },
      { id: "email", required: false,
        label: { kn: "ಇಮೇಲ್ ವಿಳಾಸ", en: "Email address" },
        explain: { kn: "ಇಮೇಲ್ ಇದ್ದರೆ ಹೇಳಿ. ಇಲ್ಲದಿದ್ದರೆ ಸ್ಕಿಪ್ ಎಂದು ಹೇಳಿ.", en: "Say your email if you have one. Otherwise say skip." } },
      { id: "account_type", required: true,
        label: { kn: "ಖಾತೆ ಪ್ರಕಾರ", en: "Account type" },
        explain: { kn: "ಸೇವಿಂಗ್ಸ್ ಅಥವಾ ಕರೆಂಟ್ ಎಂದು ಹೇಳಿ.", en: "Say savings or current." } }
    ]
  },
  kyc_update: {
    id: "kyc_update",
    name: { kn: "ಕೆವೈಸಿ ನವೀಕರಣ ಅರ್ಜಿ", en: "KYC Update Form" },
    desc: {
      kn: "ಈ ಅರ್ಜಿಯಲ್ಲಿ ಹೆಸರು, ಖಾತೆ ಸಂಖ್ಯೆ, ಮೊಬೈಲ್, ವಿಳಾಸ ಮತ್ತು ಗುರುತಿನ ಪ್ರಕಾರ ಬೇಕು. ಪಿನ್ ಅಥವಾ ಒಟಿಪಿ ಕೇಳಲಾಗುವುದಿಲ್ಲ.",
      en: "This form needs your name, account number, mobile, address and ID type. We will never ask for PIN or OTP."
    },
    fields: [
      { id: "full_name", required: true,
        label: { kn: "ಪೂರ್ಣ ಹೆಸರು", en: "Full name" },
        explain: { kn: "ಖಾತೆಯಲ್ಲಿರುವಂತೆ ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರನ್ನು ಹೇಳಿ.", en: "Say your full name as registered with the bank." } },
      { id: "account_number", required: true,
        label: { kn: "ಖಾತೆ ಸಂಖ್ಯೆ", en: "Account number" },
        explain: { kn: "ನಿಮ್ಮ ಖಾತೆ ಸಂಖ್ಯೆಯನ್ನು ಹೇಳಿ. ಇದು ಫಾರ್ಮ್‌ಗೆ ಮಾತ್ರ; ನಾವು ಅದನ್ನು ಯಾರಿಗೂ ಕಳುಹಿಸುವುದಿಲ್ಲ.", en: "Say your account number. It is only for this form; we will not send it anywhere." } },
      { id: "mobile", required: true,
        label: { kn: "ಮೊಬೈಲ್ ಸಂಖ್ಯೆ", en: "Mobile number" },
        explain: { kn: "ಹತ್ತು ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ಹೇಳಿ.", en: "Say your ten-digit mobile number." } },
      { id: "address", required: true,
        label: { kn: "ಪ್ರಸ್ತುತ ವಿಳಾಸ", en: "Current address" },
        explain: { kn: "ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಪೂರ್ಣ ವಿಳಾಸವನ್ನು ಹೇಳಿ.", en: "Say your current full address." } },
      { id: "id_type", required: true,
        label: { kn: "ಗುರುತಿನ ಪತ್ರ ಪ್ರಕಾರ", en: "ID document type" },
        explain: { kn: "ಆಧಾರ್, ಪ್ಯಾನ್ ಅಥವಾ ಮತದಾರರ ಗುರುತುಪತ್ರ ಎಂದು ಹೇಳಿ.", en: "Say Aadhaar, PAN or voter ID." } }
    ]
  }
};

function formOfferPrompt() {
  return [{ text: lang === "kn"
    ? "ಬ್ಯಾಂಕ್ ಫಾರ್ಮ್ ತುಂಬಲು ಸಹಾಯ ಬೇಕೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ."
    : "Would you like help filling out a bank form? Say yes or no." }];
}
function whichFormPrompt() {
  return [{ text: lang === "kn"
    ? "ಯಾವ ಫಾರ್ಮ್ ಬೇಕು? ಖಾತೆ ತೆರೆಯುವುದು ಎಂದು ಹೇಳಿ, ಅಥವಾ ಕೆವೈಸಿ ನವೀಕರಣ ಎಂದು ಹೇಳಿ."
    : "Which form do you need? Say account opening, or KYC update." }];
}
function parseForm(h) {
  if (FORM_ACCOUNT.test(h)) return "account_open";
  if (FORM_KYC.test(h)) return "kyc_update";
  return null;
}

/* ---------- spoken value normalizers (phone / date / email / numbers) ---------- */
const EN_NUM = {
  zero: "0", oh: "0", o: "0", one: "1", two: "2", three: "3", four: "4", five: "5",
  six: "6", seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12",
  thirteen: "13", fourteen: "14", fifteen: "15", sixteen: "16", seventeen: "17",
  eighteen: "18", nineteen: "19", twenty: "20", thirty: "30", forty: "40",
  fifty: "50", sixty: "60", seventy: "70", eighty: "80", ninety: "90"
};
const KN_NUM = {
  "ಸೊನ್ನೆ": "0", "ಶೂನ್ಯ": "0", "ಒಂದು": "1", "ಎರಡು": "2", "ಮೂರು": "3", "ನಾಲ್ಕು": "4",
  "ಐದು": "5", "ಆರು": "6", "ಏಳು": "7", "ಎಂಟು": "8", "ಒಂಬತ್ತು": "9", "ಹತ್ತು": "10",
  "ಹನ್ನೊಂದು": "11", "ಹನ್ನೆರಡು": "12", "ಹದಿಮೂರು": "13", "ಹದಿನಾಲ್ಕು": "14", "ಹದಿನೈದು": "15",
  "ಹದಿನಾರು": "16", "ಹದಿನೇಳು": "17", "ಹದಿನೆಂಟು": "18", "ಹದಿನೊಂಬತ್ತು": "19",
  "ಇಪ್ಪತ್ತು": "20", "ಮೂವತ್ತು": "30", "ನಲವತ್ತು": "40", "ಐವತ್ತು": "50",
  "ಅರವತ್ತು": "60", "ಎಪ್ಪತ್ತು": "70", "ಎಂಭತ್ತು": "80", "ತೊಂಬತ್ತು": "90"
};
function spokenToDigits(text) {
  if (!text) return "";
  // Already mostly digits?
  const pure = text.replace(/[\s\-.,]/g, "");
  if (/^\d{6,16}$/.test(pure)) return pure;
  let s = " " + text.toLowerCase().replace(/[.,]/g, " ") + " ";
  // English number words (including compounds like twenty five)
  s = s.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\s+(one|two|three|four|five|six|seven|eight|nine)\b/g,
    (_, a, b) => " " + (parseInt(EN_NUM[a], 10) + parseInt(EN_NUM[b], 10)) + " ");
  for (const [w, d] of Object.entries(EN_NUM)) {
    s = s.replace(new RegExp("\\b" + w + "\\b", "gi"), " " + d + " ");
  }
  // Kannada number words
  for (const [w, d] of Object.entries(KN_NUM)) {
    s = s.split(w).join(" " + d + " ");
  }
  // Extract all digit sequences and join
  const digits = (s.match(/\d+/g) || []).join("");
  return digits;
}
function normalizePhone(text) {
  const d = spokenToDigits(text);
  if (d.length >= 10) return d.slice(-10); // last 10 for Indian mobile
  if (d.length >= 6) return d;
  return text.trim(); // fallback to original if not enough digits
}
function normalizeEmail(text) {
  if (!text) return "";
  let s = text.toLowerCase().trim();
  // Common spoken replacements (English + Kannada)
  s = s.replace(/\s+at\s+/gi, "@").replace(/\s+ಅಟ್\s+/g, "@").replace(/\s+ಆಟ್\s+/g, "@");
  s = s.replace(/\s+dot\s+/gi, ".").replace(/\s+ಡಾಟ್\s+/g, ".").replace(/\s+ಬಿಂದು\s+/g, ".");
  s = s.replace(/\s+underscore\s+/gi, "_").replace(/\s+ಅಂಡರ್\s*ಸ್ಕೋರ್\s+/g, "_");
  s = s.replace(/\s+hyphen\s+/gi, "-").replace(/\s+dash\s+/gi, "-").replace(/\s+ಹೈಫನ್\s+/g, "-");
  s = s.replace(/\s+/g, ""); // remove remaining spaces inside email
  // Basic cleanup: ensure one @
  const atCount = (s.match(/@/g) || []).length;
  if (atCount === 1 && /\S+@\S+\.\S+/.test(s)) return s;
  return text.trim(); // if not looking like email, keep original for confirmation
}
function normalizeDate(text) {
  if (!text) return "";
  // If already numeric like 15/01/1990 or 15-01-1990
  const m1 = text.match(/(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/);
  if (m1) {
    let d = m1[1].padStart(2, "0"), mo = m1[2].padStart(2, "0"), y = m1[3];
    if (y.length === 2) y = (parseInt(y, 10) > 30 ? "19" : "20") + y;
    return `${d}/${mo}/${y}`;
  }
  // Spoken: try to pull day/month/year numbers
  const digits = spokenToDigits(text);
  // Heuristic: if we got 8 digits assume DDMMYYYY
  if (digits.length === 8) {
    return `${digits.slice(0,2)}/${digits.slice(2,4)}/${digits.slice(4)}`;
  }
  if (digits.length === 6) { // DDMMYY
    const yy = digits.slice(4);
    const y = (parseInt(yy, 10) > 30 ? "19" : "20") + yy;
    return `${digits.slice(0,2)}/${digits.slice(2,4)}/${y}`;
  }
  // Keep original spoken text for confirmation (user will confirm the interpretation)
  return text.trim();
}
function normalizeAccount(text) {
  const d = spokenToDigits(text);
  return d.length >= 6 ? d : text.trim();
}
function normalizeFieldValue(fieldId, raw) {
  if (!raw) return raw;
  const t = raw.trim();
  if (fieldId === "mobile" || fieldId === "phone") return normalizePhone(t);
  if (fieldId === "email") return normalizeEmail(t);
  if (fieldId === "dob" || fieldId === "date") return normalizeDate(t);
  if (fieldId === "account_number") return normalizeAccount(t);
  // names, address, account_type, id_type: keep full spoken text
  return t;
}

function fieldPrompt(f) {
  const lab = f.label[lang], exp = f.explain[lang];
  const opt = f.required ? "" : (lang === "kn" ? " ಇದು ಐಚ್ಛಿಕ. ಸ್ಕಿಪ್ ಎಂದು ಹೇಳಬಹುದು." : " This is optional. You can say skip.");
  return [{ text: (lang === "kn"
    ? `${lab}. ${exp}${opt} ಬೀಪ್ ನಂತರ ಉತ್ತರ ಹೇಳಿ. ಮತ್ತೆ, ಬದಲಾಯಿಸಿ, ಹಿಂದೆ, ಸಹಾಯ ಅಥವಾ ರದ್ದು ಎಂದು ಹೇಳಬಹುದು.`
    : `${lab}. ${exp}${opt} Speak your answer after the beep. You can say repeat, change, go back, help, skip or cancel.`) }];
}
function confirmValuePrompt(val) {
  return [{ text: lang === "kn"
    ? `ನಾನು ಕೇಳಿದ್ದು: ${val}. ಸರಿಯೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ. ಬದಲಾಯಿಸಲು ಬದಲಾಯಿಸಿ ಎಂದು ಹೇಳಿ.`
    : `I heard: ${val}. Is that correct? Say yes or no. Say change to correct it.` }];
}
function readBackPrompt(form, data) {
  const parts = form.fields.filter(f => data[f.id]).map(f => `${f.label[lang]}: ${data[f.id]}`);
  const body = parts.join(lang === "kn" ? "। " : ". ");
  return [{ text: lang === "kn"
    ? `ಫಾರ್ಮ್ ಪೂರ್ಣವಾಗಿದೆ. ಇಲ್ಲಿದೆ: ${body}. ದೃಢೀಕರಿಸಲು ಹೌದು ಎಂದು ಹೇಳಿ. ಬದಲಾಯಿಸಲು ಇಲ್ಲ ಎಂದು ಹೇಳಿ.`
    : `The form is complete. Here it is: ${body}. Say yes to confirm, or no to change.` }];
}

async function fieldTurn(f, data) {
  let prompt = fieldPrompt(f);
  for (let attempt = 0; attempt < 5; attempt++) {
    await speak(prompt);
    const heard = await hear();
    if (!heard) {
      prompt = cat([{ text: lang === "kn" ? "ನನಗೆ ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ." : "I did not catch that. Please say it again." }], fieldPrompt(f));
      continue;
    }
    if (CANCEL.test(heard) || /(stop|ನಿಲ್ಲಿಸಿ|ನಿಲ್ಲು)/i.test(heard)) return "cancel";
    if (GOBACK.test(heard)) return "back";
    if (SKIP.test(heard)) {
      if (!f.required) return "skip";
      prompt = cat([{ text: lang === "kn" ? "ಈ ಕ್ಷೇತ್ರ ಅಗತ್ಯವಿದೆ. ದಯವಿಟ್ಟು ಉತ್ತರ ಹೇಳಿ." : "This field is required. Please give an answer." }], fieldPrompt(f));
      continue;
    }
    if (HELP.test(heard)) {
      prompt = cat([{ text: f.explain[lang] }], fieldPrompt(f));
      continue;
    }
    if (REPEAT.test(heard)) {
      prompt = fieldPrompt(f);
      continue;
    }
    if (CHANGE.test(heard)) {
      prompt = fieldPrompt(f);
      continue;
    }
    // got a value candidate — normalize according to field type
    const value = normalizeFieldValue(f.id, heard);
    if (!value) {
      prompt = cat([{ text: lang === "kn" ? "ನನಗೆ ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ." : "I did not catch a clear answer. Please say it again." }], fieldPrompt(f));
      continue;
    }
    const ok = await turn(confirmValuePrompt(value), parseYN);
    if (ok === true) return value;
    if (ok === false) {
      prompt = fieldPrompt(f);
      continue;
    }
    // unclear confirm
    prompt = cat([{ text: lang === "kn" ? "ಸರಿ ಅಥವಾ ತಪ್ಪು ಎಂದು ಹೇಳಿ." : "Please say yes or no." }], confirmValuePrompt(value));
  }
  return null;
}

function buildFormHtml(form, data) {
  const rows = form.fields.map(f => {
    const v = data[f.id] || (lang === "kn" ? "—" : "—");
    return `<tr><th style="text-align:left;padding:8px 12px;border-bottom:1px solid #ccc">${f.label.en}<br><span lang="kn">${f.label.kn}</span></th><td style="padding:8px 12px;border-bottom:1px solid #ccc">${v}</td></tr>`;
  }).join("");
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><title>${form.name.en} – SUGAM</title>
<style>body{font-family:system-ui,sans-serif;max-width:720px;margin:24px auto;padding:0 16px;color:#111}
h1{font-size:22px;margin-bottom:4px}h2{font-size:16px;color:#444;font-weight:600}
table{width:100%;border-collapse:collapse;margin-top:20px}th{width:40%;background:#f5f5f5}
.note{margin-top:24px;font-size:13px;color:#555;border-top:1px solid #ddd;padding-top:12px}
@media print{button{display:none}}</style></head><body>
<h1>${form.name.en}</h1>
<h2 lang="kn">${form.name.kn}</h2>
<p>Filled with SUGAM voice assistance. Review carefully before submitting to your bank.</p>
<table>${rows}</table>
<p class="note">SUGAM does not send this form to any bank. Print or save it and submit it yourself through your bank’s accessible channel. Never share PIN, OTP or password.</p>
<button onclick="window.print()" style="margin-top:16px;padding:10px 18px;font-size:16px">Print this form</button>
</body></html>`;
}

async function generateForm(form, data) {
  const html = buildFormHtml(form, data);
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = (form.id || "bank-form") + "-sugam.html";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // also open printable view
  const w = window.open(url, "_blank");
  if (w) try { w.focus(); } catch (e) {}
  await speak([{ text: lang === "kn"
    ? "ಫಾರ್ಮ್ ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ ಮತ್ತು ಮುದ್ರಿಸಲು ತೆರೆಯಲಾಗಿದೆ. ಪರಿಶೀಲಿಸಿ, ನಂತರ ಬ್ಯಾಂಕ್‌ಗೆ ನೀವೇ ಸಲ್ಲಿಸಿ. ಪಿನ್ ಅಥವಾ ಒಟಿಪಿ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ."
    : "The form has been downloaded and opened for printing. Review it, then submit it yourself to the bank. Never share a PIN or OTP." }]);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function formAssistance() {
  ui("form", { title: lang === "kn" ? "ಫಾರ್ಮ್ ಸಹಾಯ" : "Form help" });
  let formId = null;
  for (let i = 0; i < 3 && !formId; i++) {
    formId = await turn(i ? cat([{ text: lang === "kn" ? "ಖಾತೆ ತೆರೆಯುವುದು ಅಥವಾ ಕೆವೈಸಿ ನವೀಕರಣ ಎಂದು ಹೇಳಿ." : "Say account opening or KYC update." }], whichFormPrompt()) : whichFormPrompt(), parseForm);
  }
  if (!formId) {
    await speak([{ text: lang === "kn" ? "ಫಾರ್ಮ್ ಆಯ್ಕೆಯಾಗಲಿಲ್ಲ. ಮುಂದುವರಿಯುತ್ತೇವೆ." : "No form selected. Continuing." }]);
    return;
  }
  const form = FORMS[formId];
  ui("form", { form, step: "intro" });
  await speak([{ text: `${form.name[lang]}. ${form.desc[lang]}` }]);
  const data = {};
  let i = 0;
  while (i < form.fields.length) {
    const f = form.fields[i];
    ui("form", { form, data, current: f.id, index: i });
    const ans = await fieldTurn(f, data);
    if (ans === "cancel") {
      await speak([{ text: lang === "kn" ? "ಫಾರ್ಮ್ ರದ್ದು ಮಾಡಲಾಗಿದೆ." : "Form filling cancelled." }]);
      return;
    }
    if (ans === "back") {
      i = Math.max(0, i - 1);
      if (data[form.fields[i].id]) delete data[form.fields[i].id];
      continue;
    }
    if (ans === "skip") {
      i++;
      continue;
    }
    if (ans == null) {
      await speak([{ text: lang === "kn" ? "ಈ ಕ್ಷೇತ್ರವನ್ನು ಬಿಟ್ಟು ಮುಂದುವರಿಯುತ್ತೇವೆ." : "Skipping this field and continuing." }]);
      i++;
      continue;
    }
    data[f.id] = ans;
    i++;
  }
  ui("form", { form, data, step: "review" });
  let confirmed = false;
  for (let r = 0; r < 2 && !confirmed; r++) {
    const ok = await turn(readBackPrompt(form, data), parseYN);
    if (ok === true) confirmed = true;
    else if (ok === false) {
      // simple re-edit: restart fields
      await speak([{ text: lang === "kn" ? "ಮತ್ತೆ ಪ್ರಾರಂಭಿಸೋಣ." : "Let’s start the fields again." }]);
      return formAssistance(); // restart whole form for simplicity
    }
  }
  if (!confirmed) {
    await speak([{ text: lang === "kn" ? "ದೃಢೀಕರಣ ಸಿಗಲಿಲ್ಲ. ಫಾರ್ಮ್ ರದ್ದು." : "No confirmation. Form cancelled." }]);
    return;
  }
  ui("form", { form, data, step: "done" });
  await generateForm(form, data);
}

/* ---------- conversation ---------- */
async function turn(prompt, parse) {
  let say = prompt;
  for (let i = 0; i < 3; i++) {
    await speak(say); const heard = await hear();
    if (!heard) { say = cat(P("nohear"), prompt); continue; }
    if (HELP.test(heard)) { say = cat(P("help"), prompt); continue; }
    if (REPEAT.test(heard) && parse(heard) === null) { say = prompt; continue; }
    const r = parse(heard); if (r !== null && r !== undefined) return r;
    say = cat(P("nohear"), prompt);
  }
  return null;
}
const KEY = "sugam.req";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
const save = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
const offset = () => parseInt(new URLSearchParams(location.search).get("day") || "0", 10) || 0;
const daysSince = r => Math.floor((Date.now() - r.sentAt) / 864e5) + offset();

async function newProblem() {
  let step = null;
  const kycNames = () => ({ photo: LINES[lang][14], sig: LINES[lang][15] });
  for (let i = 0; i < 3 && !step; i++) {
    ui("kyc", kycNames());
    const h = await turn(i ? P("askAgain") : P("ask"), parseStep);
    if (!h) continue;
    ui("kyc", Object.assign(kycNames(), { step: h }));
    const ok = await turn(P("confirm", h), parseYN);
    if (ok) step = h;
  }
  if (!step) { await speak(P("nohear")); return; }
  ui("rights", { step, kn: RIGHTS.kn(step), en: RIGHTS.en(step), legal: LINES[lang][17] });
  await speak(cat([{ text: RIGHTS[lang](step) }], P("legal")));
  const bankNames = { canara: LINES[lang][5], kbl: LINES[lang][6], sbi: LINES[lang][7], other: LINES[lang][8] };
  ui("bank", { names: bankNames });
  const bk = (await turn(P("askBank"), parseBank)) || "other";
  ui("bank", { names: bankNames, bank: bk });
  ui("letter", { text: promptText(P("letter", step)), bankName: bankNames[bk], label: LINES[lang][4] });
  const act = await turn(P("letter", step), parseSend);
  if (act !== "send") { ui("cancelled", { text: LINES[lang][MAP[lang].cancelled[0]] }); await speak(P("cancelled")); return; }
  const ref = "SGM-" + Math.floor(1000 + Math.random() * 9000);
  save({ bank: bk, step, sentAt: Date.now(), ref, reminded: false });
  log("SUGAM", (lang === "kn" ? "ಉಲ್ಲೇಖ ಸಂಖ್ಯೆ: " : "Reference: ") + ref);
  ui("sent", { ref, bankName: bankNames[bk], stepName: LINES[lang][step === "photo" ? 14 : 15], text: promptText(P("sent")) });
  await speak(P("sent"));
}

async function run() {
  if (running) return; running = true;
  try {
    lang = "kn"; ui("lang", { kn: LINES.kn[1], en: LINES.en[1] }); await speak(greet("kn"), "kn"); await speak(greet("en"), "en");
    const h = await hear("unknown"); lang = ENGLISH.test(h) ? "en" : "kn";
    document.documentElement.lang = lang; ui("chosen", { heard: h });
    /* Voice-assisted bank form filling offer – optional branch; NO keeps original flow */
    const wantForm = await turn(formOfferPrompt(), parseYN);
    if (wantForm === true) {
      await formAssistance();
      ui("done"); await speak(P("done"));
      return;
    }
    const req = load();
    if (req) {
      const d = daysSince(req); ui("request", { req, days: d, bankName: LINES[lang][({ canara: 5, kbl: 6, sbi: 7 })[req.bank] || 8], stepName: LINES[lang][req.step === "photo" ? 14 : 15] });
      if (d >= 30 && !req.reminded) {
        await speak(P("open"));
        const a = await turn(P("overdue"), parseOverdue);
        if (a === "r") { req.reminded = true; save(req); ui("request", { req, days: d, reminded: true, bankName: LINES[lang][({ canara: 5, kbl: 6, sbi: 7 })[req.bank] || 8], stepName: LINES[lang][req.step === "photo" ? 14 : 15] }); await speak(P("reminded")); }
        else if (a === "n") await newProblem();
      } else if (d >= 30) { await speak(P("reminded")); await newProblem(); }
      else { await speak(P("open")); await newProblem(); }
    } else { ui("conv"); await speak(P("none")); await newProblem(); }
    ui("done"); await speak(P("done"));
  } catch (e) {
    console.error(e); log("SUGAM", /NotAllowed|Permission/i.test(String(e)) ? "Microphone blocked. Allow the microphone and try again." : "Something went wrong. Tap to try again.");
  } finally { running = false; setState("idle", lang === "kn" ? "ಮತ್ತೆ ಪ್ರಾರಂಭಿಸಲು ಒತ್ತಿ" : "Tap to start again"); $("#start").hidden = false; $("#start").focus(); }
}
const greet = l => [{ ids: [1], text: LINES[l][1] }];

/* ---------- recorded-voice check ---------- */
async function checkVoice(l) {
  if (checking) { checking = false; return; }
  checking = true; ac = ac || new (window.AudioContext || window.webkitAudioContext)(); player = player || new Audio();
  const was = REC_ON; REC_ON = true; 
  const n = Object.keys(LINES[l]).length;
  for (let i = 1; i <= n && checking; i++) {
    const li = document.createElement("li"); li.className = "bot"; li.textContent = i + ": " + LINES[l][i] + (CL[l][i] ? "" : "  (no clip)"); $("#log").append(li); li.scrollIntoView({ block: "nearest" });
    if (CL[l][i]) { try { await play(CL[l][i]); } catch (e) {} }
    await new Promise(r => setTimeout(r, 500));
  }
  checking = false; REC_ON = was;
  const e = document.createElement("li"); e.textContent = "Check finished. Tell Claude the line numbers that sounded wrong."; $("#log").append(e);
}
function syncRecButtons() {
  const has = CL.kn && Object.keys(CL.kn).length;
  $("#recWrap").hidden = !has;
  $("#recToggle").textContent = "Recorded voice: " + (REC_ON ? "ON" : "OFF");
  $("#recToggle").setAttribute("aria-pressed", REC_ON);
}

/* ---------- start ---------- */
$("#start").addEventListener("click", async () => {
  $("#start").hidden = true;
  ac = ac || new (window.AudioContext || window.webkitAudioContext)(); await ac.resume();
  player = player || new Audio(); player.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA="; player.play().catch(() => {});
  try { await getStream(); } catch (e) { log("SUGAM", "Microphone blocked. Allow the microphone and try again."); $("#start").hidden = false; return; }
  run();
});
$("#reset").addEventListener("click", () => { try { localStorage.removeItem(KEY); } catch (e) {} location.href = location.pathname; });
$("#d30").addEventListener("click", () => { location.href = location.pathname + "?day=31"; });
$("#recToggle").addEventListener("click", () => { REC_ON = !REC_ON; store.set("sugam.rec", REC_ON ? "1" : "0"); syncRecButtons(); });
$("#chkKn").addEventListener("click", () => checkVoice("kn"));
$("#chkEn").addEventListener("click", () => checkVoice("en"));
syncRecButtons();
ui("lang", { kn: LINES.kn[1], en: LINES.en[1] });
if (!HAS_API) log("SUGAM", "Demo mode: using the browser’s own speech. Open “Connect cloud voice” below to add your Worker address.");
$("#apiStatus").textContent = HAS_API ? "Cloud voice: connected" : "Cloud voice: not connected";
if (HAS_API) $("#api").value = API;
$("#saveApi").addEventListener("click", async () => {
  const v = $("#api").value.trim().replace(/\/$/, ""), m = $("#apiMsg");
  if (!/^https:\/\/[^ ]+$/.test(v)) { m.textContent = "Please paste the full address starting with https://"; return; }
  m.textContent = "Testing…";
  try {
    const r = await fetch(v); const t = await r.text();
    if (r.ok && /SUGAM voice proxy/.test(t)) { store.set("sugam.api", v); m.textContent = "Connected. Reloading…"; setTimeout(() => location.reload(), 700); }
    else m.textContent = "That address did not answer as the SUGAM Worker. Check it and try again.";
  } catch (e) { m.textContent = "Could not reach that address. Check it and try again."; }
});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
