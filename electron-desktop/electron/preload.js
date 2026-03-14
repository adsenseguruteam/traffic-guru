const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  getLicense: () => ipcRenderer.invoke("get-license"),
  setLicense: (data) => ipcRenderer.invoke("set-license", data),
  saveLogsDialog: (content) => ipcRenderer.invoke("save-logs-dialog", content),
  openFile: (filePath) => ipcRenderer.invoke("open-file", filePath),
  isElectron: true,
});
