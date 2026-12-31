// To change the sound, replace public/sounds/sound.wav with your own file.
// BASE_URL is "/admin" here, with no slash at the end, so add one.
const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
const audio = new Audio(`${base}sounds/sound.wav`);
audio.preload = "auto";
let lastPlayed = 0;

export function playNotificationSound() {
  // One order can arrive as more than one socket event: play only once.
  if (Date.now() - lastPlayed < 3000) return;
  lastPlayed = Date.now();
  audio.currentTime = 0;
  // Browsers block sound until the user has clicked or pressed a key on the page.
  audio.play().catch(() => {
    lastPlayed = 0;
  });
}
