import { sendMessage } from "./fb.js";

const $ = (id) => document.getElementById(id);
const show = (id, text) => {
  const el = $(id);
  if (text) el.textContent = text;
  el.style.display = "block";
};

$("contactForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("contactSuccess").style.display = $("contactError").style.display = "none";
  const name = $("contactName").value.trim();
  const email = $("contactEmail").value.trim();
  const message = $("contactMessage").value.trim();
  if (!name || !email || !message) return show("contactError", "Please fill in all fields.");
  try {
    await sendMessage(name, email, message);
    $("contactForm").reset();
    show("contactSuccess");
  } catch (err) {
    show("contactError", "Could not send: " + (err.code || err.message));
  }
});
