const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("khcal", {
  changed: () => ipcRenderer.send("khcal:changed"),
  closeQuick: () => ipcRenderer.send("khcal:closeQuick"),
  googleSignIn: () => ipcRenderer.invoke("khcal:google"),
  info: () => ipcRenderer.invoke("khcal:info"),
  updateState: () => ipcRenderer.invoke("khcal:updateState"),
  updateCheck: () => ipcRenderer.invoke("khcal:updateCheck"),
  updateInstall: () => ipcRenderer.invoke("khcal:updateInstall"),
  onUpdate: (fn) => ipcRenderer.on("khcal:update", (_e, st) => fn(st)),
  onSelectDate: (fn) => ipcRenderer.on("select-date", (_e, k) => fn(k))
});
