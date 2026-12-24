const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', { quit: () => ipcRenderer.send('quit') });
contextBridge.exposeInMainWorld('steam', { achieve: id => ipcRenderer.send('achieve', id) });
