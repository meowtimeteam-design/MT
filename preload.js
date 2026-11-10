const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    // 🟢 Cầu nối vạn năng: Đảm bảo index.html gọi được 100% mọi API trong main.js
    invoke: (channel, data) => ipcRenderer.invoke(channel, data),

    // Các hàm khớp với giao diện
    getDanhSachTruyen: () => ipcRenderer.invoke('get-danh-sach-truyen'),
    getPendingTasks: (discordId) => ipcRenderer.invoke('get-pending-tasks', discordId),
    submitDone: (data) => ipcRenderer.invoke('done', data),
    addNewChap: (data) => ipcRenderer.invoke('chapmoi', data),
    submitProduct: (data) => ipcRenderer.invoke('nopsanpham', data),
    takeRandomJob: (data) => ipcRenderer.invoke('nhanviec', data),
    submitLeave: (data) => ipcRenderer.invoke('xinnghi', data),
    extendDeadline: (data) => ipcRenderer.invoke('doidl', data),

    // Lắng nghe tiến trình copy file Drive theo thời gian thực
    onCopyProgress: (callback) => {
        ipcRenderer.removeAllListeners('copy-progress');
        ipcRenderer.on('copy-progress', (event, data) => callback(data));
    },

    // Các tính năng mở rộng
    selectFile: (options) => ipcRenderer.invoke('select-file', options),
    getDroppedTasks: () => ipcRenderer.invoke('get-dropped-tasks'),
    claimDroppedTasks: (data) => ipcRenderer.invoke('nhan-drop', data),
    getBankInfo: (discordId) => ipcRenderer.invoke('nganhang', discordId),
    getLeaderboard: () => ipcRenderer.invoke('bangxephang'),
    checkAllDeadlines: () => ipcRenderer.invoke('checkhan'),
    cleanDoneQC: () => ipcRenderer.invoke('dondep'),
    syncSalary: () => ipcRenderer.invoke('dongbo'),
    extendAllDeadlines: (soNgay) => ipcRenderer.invoke('doidl_tong', soNgay),
    reloadData: () => ipcRenderer.invoke('reload-data'),
    chonAnhRaw: () => ipcRenderer.invoke('chonAnhRaw'),

    // Bộ 3 công cụ AI
    askAI: (cauhoi) => ipcRenderer.invoke('ai', { cauhoi }),
    translateAI: (data) => ipcRenderer.invoke('dichthu', data),
    ocrRawAI: (data) => ipcRenderer.invoke('docraw', data)
});