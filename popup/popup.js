const button = document.getElementById("ping-button");
const status = document.getElementById("status");

button?.addEventListener("click", async () => {
  status.textContent = "Sending message...";

  try {
    const response = await chrome.runtime.sendMessage({ type: "PING" });
    status.textContent = response?.message ?? "No response received";
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : "Request failed";
  }
});
