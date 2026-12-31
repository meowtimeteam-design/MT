const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    // Cầu nối dự phòng vạn năng
    invoke: (channel, data) => ipcRenderer.invoke(channel, data),

    // Xác thực đăng nhập OTP qua tin nhắn riêng (DM) Discord
    getAuthSession: () => ipcRenderer.invoke('auth-get-session'),
    requestAuthOTP: (discordId) => ipcRenderer.invoke('auth-request-otp', discordId),
    verifyAuthOTP: (data) => ipcRenderer.invoke('auth-verify-otp', data),
    logoutAuth: () => ipcRenderer.invoke('auth-logout'),

    // Nghiệp vụ chung (Tab 1 - Tab 7)
    getDanhSachTruyen: () => ipcRenderer.invoke('get-danh-sach-truyen'),
    getPendingTasks: (discordId) => ipcRenderer.invoke('get-pending-tasks', discordId),
    submitDone: (data) => ipcRenderer.invoke('done', data),
    addNewChap: (data) => ipcRenderer.invoke('chapmoi', data),
    submitProduct: (data) => ipcRenderer.invoke('nopsanpham', data),
    takeRandomJob: (data) => ipcRenderer.invoke('nhanviec', data),
    submitLeave: (data) => ipcRenderer.invoke('xinnghi', data),
    extendDeadline: (data) => ipcRenderer.invoke('doidl', data),
    selectFile: (options) => ipcRenderer.invoke('select-file', options),
    getDroppedTasks: () => ipcRenderer.invoke('get-dropped-tasks'),
    claimDroppedTasks: (data) => ipcRenderer.invoke('nhan-drop', data),
    getBankInfo: (discordId) => ipcRenderer.invoke('nganhang', discordId),
    getLeaderboard: () => ipcRenderer.invoke('bangxephang'),

    // Tải hàng chống leak cho Trans / Clean / Type / Fix
    downloadChapter: (data) => ipcRenderer.invoke('download-chapter', data),
    downloadChapterQC: (data) => ipcRenderer.invoke('download-chapter-qc', data),

    // Tab 8: Khu vực riêng cho QC & Quản lý QC
    getQCMembers: () => ipcRenderer.invoke('get-qc-members'),
    getUnQCChapters: () => ipcRenderer.invoke('get-unqc-chapters'),
    assignQCDeadlines: (data) => ipcRenderer.invoke('assign-qc-deadlines', data),
    getQCPendingTasks: (discordId) => ipcRenderer.invoke('get-qc-pending-tasks', discordId),
    summonManagerForQC: (data) => ipcRenderer.invoke('summon-qc-manager', data),
    scanQCFolderOptions: (data) => ipcRenderer.invoke('scan-qc-folder-options', data),
    downloadQCSelected: (data) => ipcRenderer.invoke('download-qc-selected', data),

    // Tab 9: Quản trị & Chống leak
    checkAllDeadlines: () => ipcRenderer.invoke('checkhan'),
    cleanDoneQC: () => ipcRenderer.invoke('dondep'),
    syncSalary: () => ipcRenderer.invoke('dongbo'),
    extendAllDeadlines: (soNgay) => ipcRenderer.invoke('doidl_tong', soNgay),
    reloadData: () => ipcRenderer.invoke('reload-data'),
    lookupWatermark: (code) => ipcRenderer.invoke('tra-cuu-ma-truy-vet', code),
    lockAllDriveFolders: (data) => ipcRenderer.invoke('khoa-toan-bo-drive', data),

    // Thanh tiến trình theo thời gian thực
    onCopyProgress: (callback) => {
        ipcRenderer.removeAllListeners('copy-progress');
        ipcRenderer.on('copy-progress', (event, data) => callback(data));
    },
    onDownloadProgress: (callback) => {
        ipcRenderer.removeAllListeners('download-progress');
        ipcRenderer.on('download-progress', (event, data) => callback(data));
    },
    onLockProgress: (callback) => {
        ipcRenderer.removeAllListeners('lock-progress');
        ipcRenderer.on('lock-progress', (event, data) => callback(data));
    }
});
