const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktopAlerts", {
  notify(title, body, sound) {
    ipcRenderer.send("session-alert", { title, body, sound });
  },
});
