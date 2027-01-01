// ==========================================
// 🚀 HỆ THỐNG MEOWTIME TOOL - BẢN FULL HOÀN CHỈNH (9 TAB + OTP DISCORD DM)
//    + ĐĂNG NHẬP XÁC THỰC OTP 6 SỐ QUA DM DISCORD + KHÓA CỨNG ID BACKEND
//    + TẢI QUA APP GẮN MÃ MỜ CHIA LÀN KHÔNG ĐÈ NHAU (TRANS / CLEAN / TYPE / QC / FIX)
//    + TAB QC RIÊNG: GIAO DL (MÃ 2525), XEM DL BẢNG PHỤ, TẢI CHỌN LỌC, TRIỆU HỒI QL, NỘP SP + TICK CỘT S
//    + DỌN DẸP "DONE QC" & "TYPED" BẢO TOÀN CÔNG THỨC CỘT C (CHỐNG #REF!)
//    + GHI NHẬT KÝ TẢI ẨN KÈM MÃ MÁY (DEVICE ID) + KHÓA QUYỀN DRIVE TRỰC TIẾP / TOÀN KHO
// ==========================================
const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { google } = require('googleapis');

let AdmZip = null;
try { AdmZip = require('adm-zip'); } catch (e) {}

// Độ mờ của mã truy vết (0.025 là vô hình với mắt thường, soi bằng tool vẫn cực rõ)
const WATERMARK_OPACITY = 0.025;
const QC_MANAGER_PASSCODE = '2525';
const QC_MANAGER_DISCORD_ID = '1258290926661406771';

// 🟢 Đọc file .env dự phòng cho máy cá nhân
try {
    const envPath = app.isPackaged
        ? path.join(process.resourcesPath, '..', '.env')
        : path.join(__dirname, '.env');
    require('dotenv').config({ path: envPath });
} catch (e) {}

// 🟢 CẤU HÌNH HỆ THỐNG
const DISCORD_TOKEN_PART_1 = "MTUxNDE1NzQ4NzcxMDgwMTk4MA.Gn4zFA.l7q";
const DISCORD_TOKEN_PART_2 = "_-lJ9bDYFvUYFeZJVXUOYzKvuzXg_wLxqis";

const CONFIG = {
    GOOGLE_CLIENT_ID: "922476236115-9qjlv4q3p88up8pccghqudvu7m22vrf1.apps.googleusercontent.com",
    GOOGLE_CLIENT_SECRET: "GOCSPX-" + "hXjhItMIQzndO6iap2wHSXprRLRK",
    GOOGLE_REFRESH_TOKEN: "1//04d40Be97earQCgYIARAAGAQSNwF-L9Ir_qTkZhoWZ80iOmlGWSuxp7SZXulPBNz9Crx21xPM5UV9MeSHSeyaxIYLghrVrv4TCcs",
    SPREADSHEET_ID: "15lqvGCJ32-0MjDTULlLgkZlRmtqMb0-xLP0X7SHg9gM",
    DISCORD_WEBHOOK_URL: "https://discord.com/api/webhooks/1565421591792320559/Ts4d0fF8iAvMroUATK41_I80EusCpmNOphrQz2rlC9tntH77QRekyKfc72rE0KCTvLD0",
    DISCORD_BOT_TOKEN: DISCORD_TOKEN_PART_2.includes("DÁN_NỐT_")
        ? (process.env.DISCORD_BOT_TOKEN || "")
        : (DISCORD_TOKEN_PART_1 + DISCORD_TOKEN_PART_2),
    CHANNEL_NEW_CHAP: "1517880695031337041",
    CHANNEL_DONE_TRANS: "1514252922517721119",
    CHANNEL_DONE_EDIT: "1514252895023796275",
    GOOGLE_REFRESH_TOKEN_2: "1//04X7bmrRLsf6QCgYIARAAGAQSNwF-L9IrYC3Anqe8XzzrmbPYIt31ZKpTW2EBUypBiW9uje8-WASeHuWCvoy7VFfe1XxQj-v7fps",
    GOOGLE_REFRESH_TOKEN_3: "1//04MUwzDQj3COICgYIARAAGAQSNwF-L9Ir5LLcGbO0C3TpZZv6HqCTu6oymhdbp_4bFL4Lrkj8Bj0A0qiPXkhnm9sUe76ti0tulBg",
    GOOGLE_REFRESH_TOKEN_4: "1//04y-tpmBzoQJHCgYIARAAGAQSNwF-L9IrMIW2wh1DetCL0InEn_zuieUwfXry4j967bVzrY0kywwK75vCOlw_OXJ2dzSvObS5wNY",
    CHANNEL_NHUONG_CHAP: "1535166839770972220",
    CHANNEL_NHAN_DEADLINE: "1514252812966428783",
    CHANNEL_XIN_NGHI: "1535166839770972220",
    ID_ROLE_BOSS: "1258290926661406771",
    CHANNEL_DOI_DL: "1514950540151230565",
    CHANNEL_DONE_QC: "1509818144334680126",
    CHANNEL_QC_GIAO_DL: "1509818144334680126", // Kênh báo giao DL QC & triệu hồi Quản lý QC
    CHANNEL_DONE_FIX: "1492185759971672204",
    // 🔒 DÁN ID KÊNH DISCORD RIÊNG TƯ (CHỈ BOSS + BOT XEM ĐƯỢC) ĐỂ GHI NHẬT KÝ ĐĂNG NHẬP & TẢI ẨN:
    CHANNEL_LOG_TAI: "1514183971347370025"
};

process.on('unhandledRejection', e => console.error('\n🚨 [CRASH NGẦM]:', e));
process.on('uncaughtException', e => console.error('\n🚨 [CRASH TOÀN TẬP]:', e));

let mainWindow = null;
let watermarkWin = null;

// ==========================================
// 1. HẰNG SỐ CỘT TRÊN GOOGLE SHEETS
// ==========================================
global.droppedPool = [];

// Bảng Chính (Bang_Lam_Viec)
const COL = {
    TRUYEN: 0,      // Cột A: Tên truyện
    CHAP: 1,        // Cột B: Chap
    STATUS: 2,      // Cột C: Trạng thái (ARRAYFORMULA - không ghi đè)
    TRANS: 3, LUONG_TRANS: 4, DL_TRANS: 5, DONE_TRANS: 6, NOTE_TRANS: 7,
    CLEAN: 8, LUONG_CLEAN: 9, DL_CLEAN: 10, DONE_CLEAN: 11, NOTE_CLEAN: 12,
    TYPE: 13, LUONG_TYPE: 14, DL_TYPE: 15, DONE_TYPE: 16, NOTE_TYPE: 17,
    DONE_QC: 18     // Cột S: Checkbox QC
};

// Bảng Thành Viên (Thanh_Vien)
const COL_TV = {
    EMAIL: 0,       // Cột A: Email
    BIET_DANH: 1,   // Cột B: Biệt Danh
    DISCORD: 2,     // Cột C: Discord ID
    DISCORD_ID: 2,  // Cột C: Discord ID
    ROLE: 3,        // Cột D: Role (chứa "QC" nếu là QC)
    LUONG: 4,       // Cột E: Lương
    XU: 5,          // Cột F: Xu
    NGHI: 6,        // Cột G: Nghỉ
    TRE_DL: 7,      // Cột H: Số Lần Trễ DL
    DOI_DL: 8       // Cột I: Số Lần Dời DL
};

// Bảng Phụ QLY (MANHWA & MANGA)
const COL_S2 = {
    TRUYEN: 1,      // Cột B: TÊN TRUYỆN
    STATUS: 3,      // Cột D: STATUS
    CHAP: 4,        // Cột E: CHAP
    LINK_SP: 5,     // Cột F: LINK SP
    RAW: 6,         // Cột G: RAW
    DEADLINE: 7,    // Cột H: DEADLINE (dd/mm)
    DA_UP: 8,       // Cột I: Đã up
    NOTE: 9,        // Cột J: NOTE
    TONG_LOI: 10,   // Cột K: TỔNG LỖI
    QC_NAME_DEFAULT: 11 // Cột L: NGƯỜI QC (tự tạo tiêu đề L2 nếu chưa có)
};

const ROLES = ['TRANS', 'CLEAN', 'TYPE'];
const SPREADSHEET_ID_2 = '1HyRbI9vMUXteJz_te8pGPij5Z5Ey3AhDQp7ozyf5JMI';

// ==========================================
// 2. THIẾT LẬP OAUTH 2.0 & MULTI-TOKEN ANTI-SPAM
// ==========================================
const CLIENT_ID = (CONFIG.GOOGLE_CLIENT_ID || '').trim();
const CLIENT_SECRET = (CONFIG.GOOGLE_CLIENT_SECRET || '').trim();
const refreshTokens = [];

if (CONFIG.GOOGLE_REFRESH_TOKEN) refreshTokens.push(CONFIG.GOOGLE_REFRESH_TOKEN.trim());
for (let i = 2; i <= 20; i++) {
    let t = CONFIG[`GOOGLE_REFRESH_TOKEN_${i}`];
    if (t && t.trim() !== '' && !refreshTokens.includes(t.trim())) {
        refreshTokens.push(t.trim());
    }
}

const oAuth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, "https://developers.google.com/oauthplayground");
if (refreshTokens.length > 0) oAuth2Client.setCredentials({ refresh_token: refreshTokens[0] });

const sheets = google.sheets({ version: 'v4', auth: oAuth2Client });
const drive = google.drive({ version: 'v3', auth: oAuth2Client });

let currentAccIndex = 0;
function getUploadDrive() {
    if (refreshTokens.length === 0) return { uploadDrive: drive, accNum: 1 };
    const token = refreshTokens[currentAccIndex];
    const accNum = currentAccIndex + 1;
    currentAccIndex = (currentAccIndex + 1) % refreshTokens.length;
    const authClient = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, "https://developers.google.com/oauthplayground");
    authClient.setCredentials({ refresh_token: token });
    return { uploadDrive: google.drive({ version: 'v3', auth: authClient }), accNum: accNum };
}

// ==========================================
// 3. BỘ NHỚ ĐỆM (CACHE) & CÁC HÀM PHỤ TRỢ
// ==========================================
let danhSachTruyenCache = [];
let thongTinMap = {};
let thanhVienMap = {};
let nguocThanhVienMap = {};
let bankDataMap = {};
let bangLuongMap = {};
let bangLuongList = [];
let isDataLoaded = false;
let loadingPromise = null;

function extractDriveId(url) {
    if (!url) return null;
    const m = String(url).match(/[-\w]{25,}/);
    return m ? m[0] : null;
}

function getCell(r, i) {
    return (!r || i === undefined || r.length <= i || r[i] === undefined || r[i] === null) ? "" : String(r[i]).trim();
}

function colIndexToLetter(idx) {
    let letter = '';
    let n = idx + 1;
    while (n > 0) {
        const rem = (n - 1) % 26;
        letter = String.fromCharCode(65 + rem) + letter;
        n = Math.floor((n - 1) / 26);
    }
    return letter;
}

function xoaRac(s) {
    return !s ? '' : s.toString().normalize('NFC').toLowerCase().split('(')[0].replace(/[^\p{L}\p{N}]/gu, '');
}

function layNgayVN() {
    return new Date(new Date().getTime() + 7 * 60 * 60 * 1000);
}

function layChuoiNgay(d) {
    return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
}

function layGioNgayVN() {
    const d = layNgayVN();
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    const ss = String(d.getUTCSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss} ${layChuoiNgay(d)}`;
}

function formatDL(d) {
    return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function parseDL(str, baseDate) {
    if (!str) return null;
    let p = str.trim().split(' ');
    let t = p.length >= 2 ? p[0] : "23:59:59";
    let d = p.length >= 2 ? p[1] : p[0];
    let tP = t.split(':');
    let dP = d.split('/');
    if (dP.length < 2) return null;
    let h = parseInt(tP[0]) || 23, m = parseInt(tP[1]) || 59, s = parseInt(tP[2]) || 59;
    let day = parseInt(dP[0]), mon = parseInt(dP[1]) - 1;
    let y = baseDate.getUTCFullYear(), curMon = baseDate.getUTCMonth();
    if (mon === 11 && curMon === 0) y -= 1;
    else if (mon === 0 && curMon === 11) y += 1;
    return new Date(Date.UTC(y, mon, day, h, m, s, 0));
}

function displayDL(s) {
    if (!s) return 'Trống';
    let p = s.trim().split(' ');
    return `ngày ${p.length > 1 ? p[1] : p[0]}`;
}

function layChapChuan(rows, i) {
    let chap = getCell(rows[i] || [], COL.CHAP);
    if (!chap) {
        for (let k = i - 1; k >= 0 && k >= i - 5; k--) {
            let p = getCell(rows[k] || [], COL.CHAP);
            if (p !== "") { chap = p; break; }
        }
    }
    return chap || "(Không rõ)";
}

function buildSeriesNameArray(rows, merges, seriesColIdx, chapColIdx) {
    const names = new Array(rows.length).fill("");
    (merges || []).forEach(m => {
        if (m.startColumnIndex === seriesColIdx && m.endColumnIndex === seriesColIdx + 1) {
            const topName = getCell(rows[m.startRowIndex] || [], seriesColIdx);
            if (topName) {
                for (let r = m.startRowIndex; r < Math.min(m.endRowIndex, rows.length); r++) {
                    names[r] = topName;
                }
            }
        }
    });
    let run = "";
    for (let i = 0; i < rows.length; i++) {
        const direct = getCell(rows[i] || [], seriesColIdx);
        if (names[i]) {
            run = names[i];
        } else if (direct) {
            names[i] = direct;
            run = direct;
        } else if (getCell(rows[i] || [], chapColIdx) !== "") {
            names[i] = run;
        } else {
            run = "";
        }
    }
    return names;
}

function detectSheet2QCCol(rows) {
    const headerRows = [rows[0] || [], rows[1] || []];
    for (let col = 0; col < 20; col++) {
        const h1 = getCell(headerRows[0], col).toLowerCase();
        const h2 = getCell(headerRows[1], col).toLowerCase();
        const combined = `${h1} ${h2}`.trim();
        if (!combined) continue;
        if (/(người\s*qc|nguoi\s*qc|tên\s*qc|ten\s*qc|^qc$)/i.test(combined)) {
            return col;
        }
    }
    return COL_S2.QC_NAME_DEFAULT;
}

function buildRowMap(rows) {
    let map = {};
    let run = "";
    for (let i = 1; i < rows.length; i++) {
        let r = rows[i] || [];
        let val = getCell(r, COL.TRUYEN);
        if (val !== "") run = val;
        else {
            let hw = getCell(r, 3) !== "" || getCell(r, 8) !== "" || getCell(r, 13) !== "";
            if (getCell(r, 1) === "" && !hw) run = "";
        }
        if (!run) continue;
        let chap = layChapChuan(rows, i);
        let key = `${xoaRac(run).substring(0, 50)}_${String(chap).toLowerCase().trim()}`;
        map[key] = i + 1;
        ROLES.forEach(role => {
            map[`${key}_${role.toLowerCase()}`] = { rowIndex: i + 1, r: r, truyenRaw: run, chap: chap, role: role };
        });
    }
    return map;
}

function isUserOnLeave(nickname) {
    if (!nickname) return null;
    let dId = nguocThanhVienMap[nickname.toLowerCase().trim()];
    if (!dId) return null;
    let bData = bankDataMap[dId];
    if (!bData || !bData.nghi) return null;
    let parts = bData.nghi.split('/');
    if (parts.length < 3) return null;
    let nghiDate = new Date(Date.UTC(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]), 0, 0, 0, 0));
    let today = layNgayVN();
    today.setUTCHours(0, 0, 0, 0);
    if (nghiDate >= today) {
        let diffTime = nghiDate.getTime() - today.getTime();
        let diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return { name: nickname.trim(), days: diffDays === 0 ? 1 : diffDays, date: bData.nghi };
    }
    return null;
}

function checkRoleOnLeave(assigneeStr) {
    if (!assigneeStr) return null;
    let names = assigneeStr.split(',');
    for (let name of names) {
        let leaveInfo = isUserOnLeave(name);
        if (leaveInfo) return leaveInfo;
    }
    return null;
}

// 🟢 HÀM GỬI DISCORD CÔNG KHAI
async function guiThongBaoDiscord(channelId, content) {
    const token = String(CONFIG.DISCORD_BOT_TOKEN || process.env.DISCORD_BOT_TOKEN || '')
        .replace(/^Bot\s+/i, '')
        .trim();
    const targetChannel = String(channelId || '').trim();

    if (!token) {
        dialog.showErrorBox('🚨 Chưa có Discord Bot Token!', 'Biến DISCORD_BOT_TOKEN đang bị trống trong main.js.');
        return false;
    }
    if (!targetChannel) {
        dialog.showErrorBox('🚨 Thiếu ID Kênh Discord', 'Chưa cấu hình Channel ID cho tính năng này!');
        return false;
    }

    try {
        const lines = content.split('\n');
        let currentChunk = '';
        const chunks = [];
        for (const line of lines) {
            if (currentChunk.length + line.length + 1 > 1900) {
                chunks.push(currentChunk);
                currentChunk = line;
            } else {
                currentChunk += (currentChunk === '' ? '' : '\n') + line;
            }
        }
        if (currentChunk) chunks.push(currentChunk);

        for (const chunk of chunks) {
            const res = await fetch(`https://discord.com/api/v10/channels/${targetChannel}/messages`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bot ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    content: chunk,
                    allowed_mentions: { parse: ["roles", "users", "everyone"] }
                })
            });

            if (!res.ok) {
                const errText = await res.text();
                console.error(`❌ [LỖI DISCORD KÊNH ${targetChannel}] (${res.status}):`, errText);
                let loiChiTiet = `Mã lỗi HTTP ${res.status}: ${errText}`;
                if (res.status === 401) loiChiTiet = 'Mã lỗi 401: Token Bot Discord sai hoặc đã bị khóa.';
                else if (res.status === 403) loiChiTiet = `Mã lỗi 403: Bot thiếu quyền gửi tin tại kênh ${targetChannel}.`;
                else if (res.status === 404) loiChiTiet = `Mã lỗi 404: Không tìm thấy kênh ${targetChannel}.`;
                dialog.showErrorBox('🚨 Không gửi được thông báo Discord!', loiChiTiet);
                return false;
            }
        }
        return true;
    } catch (err) {
        dialog.showErrorBox('🚨 Lỗi kết nối mạng tới Discord', err.message);
        return false;
    }
}

// 🔒 HÀM GHI NHẬT KÝ TẢI ẨN KÈM DẤU VÂN TAY MÁY TÍNH (IM LẶNG TUYỆT ĐỐI)
async function ghiNhatKyTaiAn(logContent) {
    const token = String(CONFIG.DISCORD_BOT_TOKEN || process.env.DISCORD_BOT_TOKEN || '')
        .replace(/^Bot\s+/i, '')
        .trim();
    const logChannel = String(CONFIG.CHANNEL_LOG_TAI || '').trim();
    if (!token || !logChannel || !/^\d+$/.test(logChannel)) return;

    try {
        const dev = getDeviceFingerprint();
        const fullLog = `${String(logContent || '')}\n💻 Máy: \`${dev.hostName}\` | User: \`${dev.osUser}\` | DeviceID: \`${dev.deviceId}\``;
        await fetch(`https://discord.com/api/v10/channels/${logChannel}/messages`, {
            method: 'POST',
            headers: {
                'Authorization': `Bot ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                content: fullLog.slice(0, 1950),
                allowed_mentions: { parse: [] }
            })
        });
    } catch (e) {}
}

// ==========================================
// 4. ĐỒNG BỘ DỮ LIỆU TỪ GOOGLE SHEETS
// ==========================================
async function taiDuLieuHeThong() {
    if (loadingPromise) return loadingPromise;
    loadingPromise = (async () => {
        console.log('[DATA] Đang kết nối tới Google Sheets...');
        try {
            const [rS, rT, rM, rL] = await Promise.all([
                sheets.spreadsheets.get({ spreadsheetId: CONFIG.SPREADSHEET_ID, fields: 'sheets(properties(sheetId,title),merges)' }),
                sheets.spreadsheets.values.get({ spreadsheetId: CONFIG.SPREADSHEET_ID, range: 'Thong_Tin_Truyen!A1:N5000' }),
                sheets.spreadsheets.values.get({ spreadsheetId: CONFIG.SPREADSHEET_ID, range: 'Thanh_Vien!A1:N5000' }),
                sheets.spreadsheets.values.get({ spreadsheetId: CONFIG.SPREADSHEET_ID, range: 'BẢNG LƯƠNG!B2:G5000' })
            ]);

            if (rT && rT.data) {
                let tD = [], tM = {};
                (rT.data.values || []).forEach(r => {
                    if (r[0] && String(r[0]).trim() !== "") {
                        let g = String(r[0]).trim();
                        tD.push(g);
                        tM[xoaRac(g)] = {
                            tenGoc: g,
                            loai: r[1] ? String(r[1]).trim().toLowerCase() : "manhwa",
                            ngonNgu: r[2] ? String(r[2]).trim().toLowerCase() : "",
                            transChinh: r[6] ? String(r[6]).trim() : "",
                            luongTrans: parseInt(String(r[7] || "0").replace(/[^\d]/g, '')) || 0,
                            linkDrive: r[8] ? String(r[8]).trim() : "",
                            cleanChinh: r[9] ? String(r[9]).trim() : "",
                            typeChinh: r[10] ? String(r[10]).trim() : "",
                            luongClean: parseInt(String(r[11] || "0").replace(/[^\d]/g, '')) || 0,
                            luongType: parseInt(String(r[12] || "0").replace(/[^\d]/g, '')) || 0
                        };
                    }
                });
                danhSachTruyenCache = [...new Set(tD)];
                thongTinMap = tM;
            }

            if (rM && rM.data) {
                thanhVienMap = {};
                nguocThanhVienMap = {};
                bankDataMap = {};
                (rM.data.values || []).forEach((r, idx) => {
                    if (idx === 0) return;
                    let dId = getCell(r, COL_TV.DISCORD_ID).replace(/['"\s]/g, '');
                    let bD = getCell(r, COL_TV.BIET_DANH);
                    if (dId && bD) {
                        thanhVienMap[dId] = bD;
                        nguocThanhVienMap[bD.toLowerCase()] = dId;
                        bankDataMap[dId] = {
                            row: idx + 1,
                            email: getCell(r, COL_TV.EMAIL).toLowerCase(),
                            role: getCell(r, COL_TV.ROLE),
                            chuoi: 0,
                            ngayCuoi: "",
                            luong: parseInt(String(getCell(r, COL_TV.LUONG) || "0").replace(/[^\d-]/g, '')) || 0,
                            xu: parseInt(String(getCell(r, COL_TV.XU) || "0").replace(/[^\d-]/g, '')) || 0,
                            nghi: getCell(r, COL_TV.NGHI),
                            treDL: parseInt(String(getCell(r, COL_TV.TRE_DL) || "0").replace(/[^\d-]/g, '')) || 0,
                            doiDL: parseInt(String(getCell(r, COL_TV.DOI_DL) || "0").replace(/[^\d-]/g, '')) || 0
                        };
                    }
                });
            }

            if (rL && rL.data) {
                bangLuongMap = {};
                bangLuongList = [];
                (rL.data.values || []).forEach(r => {
                    let b = getCell(r, 0);
                    if (b !== "") {
                        const bL = b.toLowerCase();
                        const sC = parseFloat(getCell(r, 1)) || 0;
                        const lC = getCell(r, 5) || "0";
                        bangLuongMap[bL] = { soChap: sC, luongCuoi: lC, tenHienThi: b };
                        bangLuongList.push({ bDanh: bL, tenHienThi: b, soChap: sC, luongCuoi: lC });
                    }
                });
            }

            isDataLoaded = true;
            console.log('[DATA] ✅ Phân tích dữ liệu xong!');
            return true;
        } catch (e) {
            console.error('❌ LỖI TẢI DỮ LIỆU:', e.message);
            isDataLoaded = false;
            return false;
        } finally {
            loadingPromise = null;
        }
    })();
    return loadingPromise;
}

// ==========================================
// 5. KHỞI TẠO CỬA SỔ ELECTRON & AUTO-UPDATE
// ==========================================
function createWindow() {
    const appVersion = app.getVersion();
    mainWindow = new BrowserWindow({
        width: 1020,
        height: 820,
        title: `Tool Quản Lý Tiến Độ - Meowtime v${appVersion}`,
        icon: path.join(__dirname, 'icon.ico'),
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    mainWindow.on('page-title-updated', (evt) => {
        evt.preventDefault();
    });

    mainWindow.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(async () => {
    createWindow();
    await taiDuLieuHeThong();
    setInterval(taiDuLieuHeThong, 3 * 60 * 1000);

    try {
        autoUpdater.checkForUpdatesAndNotify();
    } catch (err) {}

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('before-quit', () => {
    if (watermarkWin && !watermarkWin.isDestroyed()) watermarkWin.destroy();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

// ============================================================================
// 5.5. HỆ THỐNG ĐĂNG NHẬP XÁC THỰC OTP QUA DM DISCORD + KHÓA ID PHÍA BACKEND
// ============================================================================
let activeSession = null;
const otpStore = new Map(); // discordId -> { code, expiresAt, attempts, lastSentAt }

function getDeviceFingerprint() {
    const hostName = os.hostname() || 'UnknownPC';
    let osUser = 'UnknownUser';
    try { osUser = os.userInfo().username || 'UnknownUser'; } catch (e) {}
    const cpuModel = (os.cpus() && os.cpus()[0] && os.cpus()[0].model) ? os.cpus()[0].model : '';
    const raw = `${hostName}|${osUser}|${os.platform()}|${os.arch()}|${cpuModel}`;
    const deviceId = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 12).toUpperCase();
    return { deviceId, hostName, osUser, platform: `${os.platform()} (${os.arch()})` };
}

function getSessionFilePath() {
    return path.join(app.getPath('userData'), 'meowtime_auth_session.json');
}

function signSession(discordId, deviceId) {
    const secret = `${CONFIG.DISCORD_BOT_TOKEN || 'meowtime_secret'}_${deviceId}`;
    return crypto.createHmac('sha256', secret).update(String(discordId)).digest('hex');
}

function saveLocalSession(discordId, bietDanh) {
    const dev = getDeviceFingerprint();
    const sessionObj = {
        discordId: String(discordId),
        bietDanh: String(bietDanh),
        deviceId: dev.deviceId,
        loginAt: layGioNgayVN(),
        sig: signSession(discordId, dev.deviceId)
    };
    fs.writeFileSync(getSessionFilePath(), JSON.stringify(sessionObj, null, 2), 'utf8');
    activeSession = sessionObj;
    return sessionObj;
}

function loadLocalSession() {
    try {
        const fp = getSessionFilePath();
        if (!fs.existsSync(fp)) return null;
        const parsed = JSON.parse(fs.readFileSync(fp, 'utf8'));
        const dev = getDeviceFingerprint();
        if (!parsed || !parsed.discordId || parsed.deviceId !== dev.deviceId) return null;
        if (parsed.sig !== signSession(parsed.discordId, dev.deviceId)) return null;
        return parsed;
    } catch (e) {
        return null;
    }
}

function clearLocalSession() {
    activeSession = null;
    try {
        const fp = getSessionFilePath();
        if (fs.existsSync(fp)) fs.unlinkSync(fp);
    } catch (e) {}
}

async function sendDiscordDM(targetDiscordId, messageText) {
    const token = String(CONFIG.DISCORD_BOT_TOKEN || process.env.DISCORD_BOT_TOKEN || '')
        .replace(/^Bot\s+/i, '')
        .trim();
    if (!token) return { ok: false, error: 'Chưa cấu hình Discord Bot Token!' };

    try {
        const dmRes = await fetch('https://discord.com/api/v10/users/@me/channels', {
            method: 'POST',
            headers: {
                'Authorization': `Bot ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ recipient_id: String(targetDiscordId) })
        });

        if (!dmRes.ok) {
            const errData = await dmRes.json().catch(() => ({}));
            return { ok: false, status: dmRes.status, code: errData.code, error: errData.message || `HTTP ${dmRes.status}` };
        }

        const dmChannel = await dmRes.json();
        if (!dmChannel || !dmChannel.id) {
            return { ok: false, error: 'Không tạo được kênh tin nhắn riêng với tài khoản này.' };
        }

        const msgRes = await fetch(`https://discord.com/api/v10/channels/${dmChannel.id}/messages`, {
            method: 'POST',
            headers: {
                'Authorization': `Bot ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ content: messageText })
        });

        if (!msgRes.ok) {
            const errData = await msgRes.json().catch(() => ({}));
            return { ok: false, status: msgRes.status, code: errData.code, error: errData.message || `HTTP ${msgRes.status}` };
        }

        return { ok: true };
    } catch (err) {
        return { ok: false, error: err.message };
    }
}

const _origIpcHandle = ipcMain.handle.bind(ipcMain);

// 1. Kiểm tra phiên đăng nhập khi mở app (tự hủy nếu bị xóa khỏi bảng Thanh_Vien)
_origIpcHandle('auth-get-session', async () => {
    if (!isDataLoaded) await taiDuLieuHeThong();
    const saved = loadLocalSession();
    if (!saved) {
        activeSession = null;
        return { loggedIn: false };
    }

    const latestName = thanhVienMap[saved.discordId];
    if (!latestName) {
        clearLocalSession();
        return {
            loggedIn: false,
            message: '🔒 Tài khoản này không còn trong danh sách Thanh_Vien, vui lòng liên hệ Quản lý!'
        };
    }

    saved.bietDanh = latestName;
    activeSession = saved;
    const role = (bankDataMap[saved.discordId] && bankDataMap[saved.discordId].role) || '';
    return {
        loggedIn: true,
        discordId: saved.discordId,
        bietDanh: latestName,
        role
    };
});

// 2. Gửi mã OTP 6 số vào DM Discord
_origIpcHandle('auth-request-otp', async (event, discordIdRaw) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const cleanId = String(discordIdRaw || '').replace(/['"\s]/g, '');
        if (!/^\d{15,22}$/.test(cleanId)) {
            return { success: false, message: '⚠️ ID Discord phải là dãy số hợp lệ (17–20 chữ số)!' };
        }

        const bietDanh = thanhVienMap[cleanId];
        if (!bietDanh) {
            return { success: false, message: '❌ ID Discord này chưa được đăng ký trong bảng Thanh_Vien!' };
        }

        const now = Date.now();
        const existing = otpStore.get(cleanId);
        if (existing && (now - existing.lastSentAt) < 60 * 1000) {
            const waitSec = Math.ceil((60 * 1000 - (now - existing.lastSentAt)) / 1000);
            return { success: false, message: `⏳ Vui lòng đợi ${waitSec} giây nữa rồi mới gửi lại mã OTP!` };
        }

        const code = String(crypto.randomInt(100000, 1000000));
        const dev = getDeviceFingerprint();
        const dmText =
            `🔐 **MÃ XÁC THỰC ĐĂNG NHẬP MEOWTIME TOOL**\n` +
            `👤 Thành viên: **${bietDanh}**\n` +
            `🔑 Mã OTP của bạn là: **\`${code}\`** *(có hiệu lực trong 5 phút)*\n` +
            `💻 Thiết bị yêu cầu: \`${dev.hostName}\` (${dev.platform})\n\n` +
            `⚠️ *Tuyệt đối không gửi mã này cho bất kỳ ai. Nếu không phải bạn yêu cầu đăng nhập, hãy báo ngay cho Boss!*`;

        const sendRes = await sendDiscordDM(cleanId, dmText);
        if (!sendRes.ok) {
            if (sendRes.code === 50007 || sendRes.status === 403) {
                return {
                    success: false,
                    message:
                        '❌ Bot không nhắn tin riêng (DM) được cho tài khoản Discord của bạn!\n' +
                        '👉 Cách bật: Vào Server Meowtime trên Discord → Chuột phải vào tên Server → Chọn **Cài đặt quyền riêng tư (Privacy Settings)** → Bật mục **Tin nhắn trực tiếp (Direct Messages)** rồi bấm Gửi Mã lại nhé.'
                };
            }
            return { success: false, message: `❌ Không gửi được mã OTP qua Discord (${sendRes.error || 'Lỗi không xác định'}).` };
        }

        otpStore.set(cleanId, {
            code,
            expiresAt: now + 5 * 60 * 1000,
            attempts: 0,
            lastSentAt: now
        });

        return {
            success: true,
            bietDanh,
            message: `📨 Đã gửi mã OTP 6 số vào **tin nhắn riêng (DM) Discord** của **${bietDanh}**! Hãy mở Discord kiểm tra và nhập mã vào ô bên dưới.`
        };
    } catch (err) {
        return { success: false, message: '❌ Lỗi gửi OTP: ' + err.message };
    }
});

// 3. Xác nhận mã OTP & khóa phiên đăng nhập theo máy tính hiện tại
_origIpcHandle('auth-verify-otp', async (event, payload) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const cleanId = String((payload && payload.discordId) || '').replace(/['"\s]/g, '');
        const inputCode = String((payload && payload.code) || '').replace(/\s/g, '');

        const record = otpStore.get(cleanId);
        if (!record) {
            return { success: false, message: '⚠️ Bạn chưa yêu cầu gửi mã OTP hoặc mã đã bị hủy. Vui lòng bấm Gửi Mã lại!' };
        }

        if (Date.now() > record.expiresAt) {
            otpStore.delete(cleanId);
            return { success: false, message: '⏰ Mã OTP đã hết hạn (quá 5 phút). Vui lòng bấm Gửi Mã mới!' };
        }

        if (record.code !== inputCode) {
            record.attempts += 1;
            const left = 5 - record.attempts;
            if (left <= 0) {
                otpStore.delete(cleanId);
                await ghiNhatKyTaiAn(
                    `🚨 **[CẢNH BÁO NHẬP SAI OTP 5 LẦN]** — \`${layGioNgayVN()}\`\n` +
                    `🎯 ID bị thử đăng nhập: \`${cleanId}\` (**${thanhVienMap[cleanId] || 'Không rõ'}**)`
                );
                return { success: false, message: '🚫 Nhập sai mã OTP quá 5 lần! Mã đã bị hủy, vui lòng gửi lại mã mới.' };
            }
            return { success: false, message: `❌ Mã OTP không đúng! Bạn còn **${left} lần** thử.` };
        }

        otpStore.delete(cleanId);
        const bietDanh = thanhVienMap[cleanId];
        if (!bietDanh) {
            return { success: false, message: '❌ Không tìm thấy thành viên trong bảng Thanh_Vien!' };
        }

        saveLocalSession(cleanId, bietDanh);
        const role = (bankDataMap[cleanId] && bankDataMap[cleanId].role) || '';

        await ghiNhatKyTaiAn(
            `🔑 **[LOG ĐĂNG NHẬP OTP THÀNH CÔNG]** — \`${layGioNgayVN()}\`\n` +
            `👤 **${bietDanh}** (\`${cleanId}\` | Role: ${role || 'Trống'})`
        );

        return {
            success: true,
            discordId: cleanId,
            bietDanh,
            role,
            message: `✅ Xác thực thành công! Xin chào **${bietDanh}**.`
        };
    } catch (err) {
        return { success: false, message: '❌ Lỗi xác thực OTP: ' + err.message };
    }
});

// 4. Đăng xuất
_origIpcHandle('auth-logout', async () => {
    clearLocalSession();
    return { success: true };
});

// BỌC BẢO VỆ TOÀN BỘ LỆNH IPC PHÍA SAU: BẮT BUỘC ĐĂNG NHẬP & ÉP DÙNG ĐÚNG ID ĐÃ XÁC THỰC
const PUBLIC_CHANNELS = new Set(['get-danh-sach-truyen']);
const STRING_ID_CHANNELS = new Set(['get-pending-tasks', 'nganhang', 'get-qc-pending-tasks']);
const OBJECT_ID_CHANNELS = new Set([
    'done', 'nopsanpham', 'nhanviec', 'nhan-drop', 'xinnghi', 'doidl',
    'download-chapter', 'download-chapter-qc', 'summon-qc-manager',
    'scan-qc-folder-options', 'download-qc-selected'
]);

ipcMain.handle = (channel, listener) => {
    return _origIpcHandle(channel, async (event, ...args) => {
        if (!PUBLIC_CHANNELS.has(channel)) {
            if (!activeSession || !activeSession.discordId) {
                return { success: false, message: '🔒 Bạn chưa đăng nhập xác thực OTP! Vui lòng đăng nhập lại.' };
            }
            if (STRING_ID_CHANNELS.has(channel)) {
                args[0] = activeSession.discordId;
            } else if (OBJECT_ID_CHANNELS.has(channel)) {
                args[0] = Object.assign({}, args[0] || {}, {
                    discordId: activeSession.discordId,
                    id: activeSession.discordId
                });
            }
        }
        return await listener(event, ...args);
    });
};

// ==========================================
// 6. CÁC LỆNH IPC NGHIỆP VỤ CHÍNH (TAB 1 - TAB 7 & TAB 9)
// ==========================================
ipcMain.handle('get-danh-sach-truyen', async () => {
    if (!isDataLoaded) await taiDuLieuHeThong();
    return danhSachTruyenCache;
});

ipcMain.handle('reload-data', async () => {
    const ok = await taiDuLieuHeThong();
    return { success: ok, message: ok ? '✅ Đã làm mới dữ liệu từ Google Sheets!' : '❌ Lỗi kết nối Google Sheets!' };
});

ipcMain.handle('select-file', async (event, options) => {
    const res = await dialog.showOpenDialog(mainWindow, {
        properties: ['openFile'],
        filters: options && options.filters ? options.filters : [
            { name: 'Files', extensions: ['zip', 'rar', 'png', 'jpg', 'jpeg', 'webp'] }
        ]
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    return res.filePaths[0];
});

ipcMain.handle('get-pending-tasks', async (event, arg) => {
    if (!isDataLoaded) await taiDuLieuHeThong();
    if (!isDataLoaded) return { success: false, message: '❌ Chưa kết nối được với Google Sheets! Vui lòng kiểm tra mạng.' };

    const rawId = typeof arg === 'string' ? arg : (arg && arg.discordId ? arg.discordId : '');
    const cleanId = String(rawId).replace(/['"\s]/g, '');
    const bietDanh = thanhVienMap[cleanId];
    if (!bietDanh) return { success: false, message: 'Lỗi: ID Discord chưa được đăng ký!' };

    try {
        const resWork = await sheets.spreadsheets.values.get({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            range: 'Bang_Lam_Viec!A1:Z5000'
        });
        const rows = resWork.data.values || [];
        let pTasks = [];
        let runT = "";
        let vnToday = layNgayVN();

        for (let i = 1; i < rows.length; i++) {
            let r = rows[i] || [];
            if (getCell(r, 0)) runT = getCell(r, 0);
            else if (getCell(r, 1) === "" && !getCell(r, 3) && !getCell(r, 8) && !getCell(r, 13)) runT = "";

            if (!runT) continue;
            let chap = layChapChuan(rows, i);
            ROLES.forEach(role => {
                let cellWorkers = getCell(r, COL[role]).toLowerCase().split(',').map(s => s.trim());
                let doneVal = getCell(r, COL[`DONE_${role}`]).toLowerCase();
                if (cellWorkers.includes(bietDanh.toLowerCase()) && doneVal !== 'x' && doneVal !== 'true') {
                    let dlStr = getCell(r, COL[`DL_${role}`]);
                    let dlDate = parseDL(dlStr, vnToday);
                    let isOverdue = dlDate ? (vnToday.getTime() > dlDate.getTime()) : false;

                    pTasks.push({
                        id: `${xoaRac(runT).substring(0, 50)}_${chap.toLowerCase().trim()}_${role.toLowerCase()}`,
                        rowIndex: i + 1,
                        role: role,
                        truyenRaw: runT,
                        chap: chap,
                        dlStr: dlStr,
                        isOverdue: isOverdue
                    });
                }
            });
        }
        return { success: true, bietDanh, tasks: pTasks };
    } catch (err) {
        return { success: false, message: '❌ Lỗi tải danh sách việc: ' + err.message };
    }
});

// --- TAB 1: BÁO DONE & NỘP SẢN PHẨM TÍCH HỢP ---
ipcMain.handle('done', async (event, payload) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const discordId = String(payload.discordId || payload.id || '').replace(/['"\s]/g, '');
        const bietDanh = thanhVienMap[discordId];
        if (!bietDanh) return { success: false, message: 'Lỗi: ID Discord chưa được đăng ký!' };

        const resWork = await sheets.spreadsheets.values.get({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            range: 'Bang_Lam_Viec!A1:Z5000'
        });
        let rowMap = buildRowMap(resWork.data.values || []);

        let targetIds = payload.taskIds || [];
        if (targetIds.length === 0) {
            return { success: false, message: '❌ Vui lòng tick chọn ít nhất 1 deadline để báo Done!' };
        }

        const selectedRole = String(payload.role || payload.vitri || '').toUpperCase();
        const linkInput = payload.link ? String(payload.link).trim() : '';
        const zipFilePath = payload.filePath ? String(payload.filePath).trim() : '';

        let validTargets = [];
        let rD = [];
        let hasTrans = false;
        let requiresProduct = false;

        for (let v of targetIds) {
            let target = rowMap[v];
            if (!target) continue;
            let role = target.role;

            let curDone = getCell(target.r, COL[`DONE_${role}`]).toLowerCase();
            if (curDone === 'x' || curDone === 'true') {
                rD.push(`- **[${role}]** ${target.truyenRaw} (C.${target.chap}) - *Đã báo Done từ trước*`);
                continue;
            }

            if (role === 'TRANS') hasTrans = true;
            if (role === 'CLEAN' || role === 'TYPE') requiresProduct = true;

            validTargets.push(target);
        }

        if (validTargets.length === 0) {
            return {
                success: false,
                message: rD.length > 0 ? rD.join('\n') : '❌ Không tìm thấy Chap tương ứng trên Bảng Làm Việc!'
            };
        }

        let uploadedLinksMsg = [];
        if (requiresProduct) {
            if (!linkInput && !zipFilePath) {
                return {
                    success: false,
                    message: '❌ Bắt buộc phải dán Link Drive hoặc chọn File ZIP sản phẩm khi báo Done vị trí Edit Full / Clean / Type!'
                };
            }
            if (linkInput && !linkInput.startsWith('http')) {
                return { success: false, message: '❌ Link Drive phải bắt đầu bằng http!' };
            }

            let chapGroups = {};
            for (let t of validTargets) {
                if (t.role === 'TRANS') continue;
                let normTr = xoaRac(t.truyenRaw);
                let gKey = `${normTr}___${t.chap}`;
                if (!chapGroups[gKey]) {
                    chapGroups[gKey] = { normTruyen: normTr, truyenRaw: t.truyenRaw, chap: t.chap, roles: new Set() };
                }
                chapGroups[gKey].roles.add(t.role);
            }

            const { uploadDrive, accNum } = getUploadDrive();

            for (let gKey of Object.keys(chapGroups)) {
                let grp = chapGroups[gKey];
                let info = thongTinMap[grp.normTruyen];
                if (!info) return { success: false, message: `❌ Không tìm thấy thông tin truyện "${grp.truyenRaw}".` };

                const parentFolderId = extractDriveId(info.linkDrive);
                if (!parentFolderId) return { success: false, message: `❌ Cột "Link Drive" của truyện "${info.tenGoc}" đang trống.` };

                const chapFolderName = `${grp.chap}`;
                const roleFolderName = (selectedRole === 'EDIT_FULL' || (grp.roles.has('CLEAN') && grp.roles.has('TYPE')))
                    ? 'EDIT'
                    : Array.from(grp.roles)[0];

                let chapFolderId, roleFolderId;
                try {
                    const chapSearch = await uploadDrive.files.list({
                        q: `'${parentFolderId}' in parents and name = '${chapFolderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
                        fields: 'files(id)'
                    });
                    if (chapSearch.data.files && chapSearch.data.files.length > 0) {
                        chapFolderId = chapSearch.data.files[0].id;
                    } else {
                        const folder = await uploadDrive.files.create({
                            resource: { name: chapFolderName, mimeType: 'application/vnd.google-apps.folder', parents: [parentFolderId] },
                            fields: 'id'
                        });
                        chapFolderId = folder.data.id;
                    }

                    const roleSearch = await uploadDrive.files.list({
                        q: `'${chapFolderId}' in parents and name = '${roleFolderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
                        fields: 'files(id, webViewLink)'
                    });
                    if (roleSearch.data.files && roleSearch.data.files.length > 0) {
                        roleFolderId = roleSearch.data.files[0].id;
                    } else {
                        const folderRole = await uploadDrive.files.create({
                            resource: { name: roleFolderName, mimeType: 'application/vnd.google-apps.folder', parents: [chapFolderId] },
                            fields: 'id, webViewLink'
                        });
                        roleFolderId = folderRole.data.id;
                    }
                } catch (err) {
                    return { success: false, message: `❌ Lỗi truy cập/tạo folder Drive: ${err.message}` };
                }

                if (zipFilePath) {
                    try {
                        const fileName = path.basename(zipFilePath);
                        await uploadDrive.files.create({
                            requestBody: { name: fileName, parents: [roleFolderId] },
                            media: { mimeType: 'application/zip', body: fs.createReadStream(zipFilePath) }
                        });
                        uploadedLinksMsg.push(`📂 **${info.tenGoc} (C.${grp.chap} - ${roleFolderName}):** Đã tải **${fileName}** *(Acc #${accNum})*`);
                    } catch (err) {
                        return { success: false, message: `❌ Lỗi tải file zip: ${err.message}` };
                    }
                } else if (linkInput) {
                    const sourceFolderId = extractDriveId(linkInput);
                    if (!sourceFolderId) return { success: false, message: '❌ Link Folder Drive không hợp lệ.' };
                    let filesToCopy = [], sucC = 0, pt = null;
                    try {
                        do {
                            const res = await uploadDrive.files.list({
                                q: `'${sourceFolderId}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`,
                                fields: 'nextPageToken, files(id, name)',
                                pageToken: pt
                            });
                            filesToCopy = filesToCopy.concat(res.data.files);
                            pt = res.data.nextPageToken;
                        } while (pt);

                        if (filesToCopy.length === 0) {
                            return { success: false, message: `⚠️ Folder nguồn trống hoặc chưa mở quyền xem!` };
                        }

                        for (let idx = 0; idx < filesToCopy.length; idx++) {
                            const f = filesToCopy[idx];
                            if (mainWindow) {
                                mainWindow.webContents.send('copy-progress', { current: idx + 1, total: filesToCopy.length });
                            }
                            try {
                                await uploadDrive.files.copy({ fileId: f.id, requestBody: { parents: [roleFolderId], name: f.name } });
                                sucC++;
                            } catch (e) {}
                            await new Promise(r => setTimeout(r, 200));
                        }
                        uploadedLinksMsg.push(`📂 **${info.tenGoc} (C.${grp.chap} - ${roleFolderName}):** Đã copy **${sucC}/${filesToCopy.length}** file *(Acc #${accNum})*`);
                    } catch (e) {
                        return { success: false, message: '❌ Lỗi quét file trên Drive.' };
                    }
                }
            }
        }

        let dU = [], lC = 0, vnToday = layNgayVN(), tTypeList = [], lateCount = 0, doneCount = 0;

        for (let target of validTargets) {
            let rI = target.rowIndex;
            let role = target.role;

            dU.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL[`DONE_${role}`])}${rI}`, values: [[true]] });
            doneCount++;

            let info = thongTinMap[xoaRac(target.truyenRaw)];
            if (info) {
                if (role === 'TRANS') lC += info.luongTrans;
                else if (role === 'CLEAN') lC += info.luongClean;
                else if (role === 'TYPE') lC += info.luongType;
            }

            let dl = getCell(target.r, COL[`DL_${role}`]);
            let ns = "Đúng hạn";
            let isLate = false;
            if (dl) {
                let dp = parseDL(dl, vnToday);
                if (dp && vnToday.getTime() > dp.getTime()) {
                    let d = Math.floor(Math.floor((vnToday.getTime() - dp.getTime()) / 1000) / 86400);
                    if (d > 0) { isLate = true; ns = `Trễ ${d} ngày`; lateCount++; }
                }
            }
            dU.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL[`NOTE_${role}`])}${rI}`, values: [[ns]] });
            rD.push(`- **[${role}]** ${target.truyenRaw} (C.${target.chap}) - *${ns}*`);

            if (isLate && (role === 'TRANS' || role === 'CLEAN')) {
                if (getCell(target.r, COL.TYPE)) {
                    let dDNext = new Date(vnToday.getTime() + 24 * 3600 * 1000);
                    dU.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL.DL_TYPE)}${rI}`, values: [[formatDL(dDNext)]] });
                    rD.push(`  ↳ ⏰ *(Trễ Domino)* Dời DL **[TYPE]** sang: **${displayDL(formatDL(dDNext))}**`);
                }
            }

            if (role === 'TRANS' || role === 'CLEAN') {
                let typStr = getCell(target.r, COL.TYPE) || (info ? info.typeChinh : "");
                if (typStr) {
                    typStr.split(',').forEach(tName => {
                        let cleanName = tName.trim();
                        let dId = nguocThanhVienMap[cleanName.toLowerCase()];
                        if (dId && dId !== discordId) {
                            if (!tTypeList.includes(`<@${dId}>`)) tTypeList.push(`<@${dId}>`);
                        } else if (cleanName !== "" && cleanName.toLowerCase() !== bietDanh.toLowerCase()) {
                            if (!tTypeList.includes(`**${cleanName}**`)) tTypeList.push(`**${cleanName}**`);
                        }
                    });
                }
            }
        }

        let bD = bankDataMap[discordId];
        if (bD) {
            bD.xu += doneCount * 10;
            bD.luong += lC;
            bD.treDL += lateCount;
            dU.push(
                { range: `Thanh_Vien!${colIndexToLetter(COL_TV.XU)}${bD.row}`, values: [[bD.xu]] },
                { range: `Thanh_Vien!${colIndexToLetter(COL_TV.LUONG)}${bD.row}`, values: [[bD.luong]] }
            );
            if (lateCount > 0) {
                dU.push({ range: `Thanh_Vien!${colIndexToLetter(COL_TV.TRE_DL)}${bD.row}`, values: [[bD.treDL]] });
            }
        }

        await sheets.spreadsheets.values.batchUpdate({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            requestBody: { valueInputOption: 'USER_ENTERED', data: dU }
        });

        let headerAction = requiresProduct ? 'đã **NỘP SẢN PHẨM & BÁO DONE**' : 'đã báo **DONE**';
        let finalMsg = `✅ <@${discordId}> (**${bietDanh}**) ${headerAction}:\n${rD.join('\n')}`;
        if (uploadedLinksMsg.length > 0) finalMsg += `\n${uploadedLinksMsg.join('\n')}`;
        finalMsg += `\n💰 Lương: +${lC.toLocaleString()} đ | Xu: +${doneCount * 10}`;
        if (tTypeList.length > 0) finalMsg += `\n⏩ Mời **Type:** ${tTypeList.join(', ')} vào App tải hàng nhận việc.`;

        const doneChannel = hasTrans ? CONFIG.CHANNEL_DONE_TRANS : CONFIG.CHANNEL_DONE_EDIT;
        await guiThongBaoDiscord(doneChannel, finalMsg);
        return { success: true, message: finalMsg };
    } catch (err) {
        return { success: false, message: '❌ Lỗi báo Done: ' + err.message };
    }
});

// --- TAB 2: THÊM CHAP MỚI (BẢNG CHÍNH + BẢNG PHỤ QLY TỰ ĐỘNG TẠO KHUNG MỚI) ---
ipcMain.handle('chapmoi', async (event, payload) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const tenTruyenInput = xoaRac(payload.truyen || payload.tentruyen);
        const chapInput = String(payload.chap || '').trim();
        const info = thongTinMap[tenTruyenInput];

        if (!info || !info.transChinh) {
            return { success: false, message: `❌ Không tìm thấy truyện hoặc chưa có Trans cứng!` };
        }

        let transLeave = checkRoleOnLeave(info.transChinh);
        let cleanLeave = checkRoleOnLeave(info.cleanChinh);
        let typeLeave = checkRoleOnLeave(info.typeChinh);

        let chapList = chapInput.includes('-')
            ? (function () {
                let p = chapInput.split('-');
                let a = [];
                for (let c = parseFloat(p[0]); c <= parseFloat(p[1]); c++) a.push(c.toString());
                return a;
            })()
            : (chapInput.includes(',') ? chapInput.split(',').map(s => s.trim()) : [chapInput]);
        const numChaps = chapList.length;

        // =====================================================================
        // PHẦN 1: GHI VÀO BẢNG CHÍNH (Bang_Lam_Viec)
        // =====================================================================
        const [resWork, resSheet] = await Promise.all([
            sheets.spreadsheets.values.get({ spreadsheetId: CONFIG.SPREADSHEET_ID, range: 'Bang_Lam_Viec!A1:Z5000' }),
            sheets.spreadsheets.get({ spreadsheetId: CONFIG.SPREADSHEET_ID, fields: 'sheets(properties(sheetId,title),merges)' })
        ]);

        const rows = resWork.data.values || [];
        let sheetData = resSheet.data.sheets.find(s => s.properties.title === 'Bang_Lam_Viec');
        let sheetId = sheetData ? sheetData.properties.sheetId : 0;
        let liveMerges = sheetData && sheetData.merges ? sheetData.merges.filter(m => m.startColumnIndex === 0 && m.endColumnIndex === 1) : [];

        let targetRowIndex = -1, startMergeIndex = -1, originalMergeEndIndex = -1, lastRowOfSeries = -1, runningTruyen = "";
        let realLastRow = 1;
        for (let i = rows.length - 1; i >= 1; i--) {
            if (getCell(rows[i], 0) || getCell(rows[i], 3) || getCell(rows[i], 8) || getCell(rows[i], 13)) {
                realLastRow = i;
                break;
            }
        }

        for (let i = 1; i <= realLastRow; i++) {
            let r = rows[i] || [];
            if (getCell(r, 0) !== "") runningTruyen = getCell(r, 0);
            else {
                let hasWorker = getCell(r, 3) !== "" || getCell(r, 8) !== "" || getCell(r, 13) !== "";
                if (getCell(r, 1) === "" && !hasWorker) runningTruyen = "";
            }

            if (runningTruyen !== "" && xoaRac(runningTruyen) === tenTruyenInput) {
                let inMerge = liveMerges.find(m => i >= m.startRowIndex && i < m.endRowIndex);
                if (startMergeIndex === -1 && inMerge) {
                    startMergeIndex = inMerge.startRowIndex;
                    originalMergeEndIndex = inMerge.endRowIndex;
                } else if (startMergeIndex === -1 && !inMerge) {
                    startMergeIndex = i;
                    originalMergeEndIndex = i + 1;
                }
                if (getCell(r, 1) !== "") lastRowOfSeries = i;
                if (getCell(r, 1) === "" && targetRowIndex === -1) targetRowIndex = i + 1;
            }
        }

        let isNewSeries = (startMergeIndex === -1 && lastRowOfSeries === -1);
        let insertIndex = isNewSeries ? realLastRow + 1 : (lastRowOfSeries !== -1 ? lastRowOfSeries + 1 : targetRowIndex - 1);
        let reqs = [];

        if (isNewSeries) {
            reqs.push({ insertDimension: { range: { sheetId: sheetId, dimension: "ROWS", startIndex: insertIndex, endIndex: insertIndex + numChaps + 1 }, inheritFromBefore: false } });
            reqs.push({ repeatCell: { range: { sheetId: sheetId, startRowIndex: insertIndex, endRowIndex: insertIndex + 1 }, cell: { userEnteredFormat: { backgroundColor: { red: 0, green: 0, blue: 0 } } }, fields: "userEnteredFormat.backgroundColor" } });
            reqs.push({ repeatCell: { range: { sheetId: sheetId, startRowIndex: insertIndex + 1, endRowIndex: insertIndex + 1 + numChaps }, cell: { userEnteredFormat: { backgroundColor: { red: 1, green: 1, blue: 1 } } }, fields: "userEnteredFormat.backgroundColor" } });
            if (numChaps > 1) {
                reqs.push({ mergeCells: { range: { sheetId: sheetId, startRowIndex: insertIndex + 1, endRowIndex: insertIndex + 1 + numChaps, startColumnIndex: 0, endColumnIndex: 1 }, mergeType: "MERGE_COLUMNS" } });
            }
        } else {
            if (startMergeIndex !== -1) {
                reqs.push({ unmergeCells: { range: { sheetId: sheetId, startRowIndex: startMergeIndex, endRowIndex: originalMergeEndIndex, startColumnIndex: 0, endColumnIndex: 1 } } });
            }
            reqs.push({ insertDimension: { range: { sheetId: sheetId, dimension: "ROWS", startIndex: insertIndex, endIndex: insertIndex + numChaps }, inheritFromBefore: false } });
            if (startMergeIndex !== -1) {
                reqs.push({ mergeCells: { range: { sheetId: sheetId, startRowIndex: startMergeIndex, endRowIndex: originalMergeEndIndex + numChaps, startColumnIndex: 0, endColumnIndex: 1 }, mergeType: "MERGE_COLUMNS" } });
            }
        }

        try {
            await sheets.spreadsheets.batchUpdate({ spreadsheetId: CONFIG.SPREADSHEET_ID, requestBody: { requests: reqs } });
        } catch (e) {
            return { success: false, message: '❌ Lỗi Google Sheets API phản hồi chậm, hãy thử lại nhé!' };
        }

        let vn = layNgayVN();
        let dU = [];
        let dlFirstTr = "", dlLastTr = "", dlFirstCl = "", dlLastCl = "", dlFirstTy = "", dlLastTy = "";
        let startDataRow = isNewSeries ? insertIndex + 2 : insertIndex + 1;

        if (isNewSeries) {
            dU.push({ range: `Bang_Lam_Viec!A${startDataRow}`, values: [[info.tenGoc]] });
        }

        for (let k = 0; k < numChaps; k++) {
            let rI = startDataRow + k;
            let c = chapList[k];
            let dlTr = formatDL(new Date(vn.getTime() + (k + 1) * 86400000));
            let dlTy = formatDL(new Date(vn.getTime() + (k + 2) * 86400000));
            if (k === 0) { dlFirstTr = dlTr; dlFirstCl = dlTr; dlFirstTy = dlTy; }
            if (k === numChaps - 1) { dlLastTr = dlTr; dlLastCl = dlTr; dlLastTy = dlTy; }

            dU.push(
                { range: `Bang_Lam_Viec!B${rI}`, values: [[c]] },
                { range: `Bang_Lam_Viec!D${rI}`, values: [[transLeave ? "" : info.transChinh]] },
                { range: `Bang_Lam_Viec!E${rI}`, values: [[info.luongTrans]] },
                { range: `Bang_Lam_Viec!F${rI}`, values: [[dlTr]] }
            );
            if (info.cleanChinh) {
                dU.push(
                    { range: `Bang_Lam_Viec!I${rI}`, values: [[cleanLeave ? "" : info.cleanChinh]] },
                    { range: `Bang_Lam_Viec!J${rI}`, values: [[info.luongClean]] },
                    { range: `Bang_Lam_Viec!K${rI}`, values: [[dlTr]] }
                );
            }
            if (info.typeChinh) {
                dU.push(
                    { range: `Bang_Lam_Viec!N${rI}`, values: [[typeLeave ? "" : info.typeChinh]] },
                    { range: `Bang_Lam_Viec!O${rI}`, values: [[info.luongType]] },
                    { range: `Bang_Lam_Viec!P${rI}`, values: [[dlTy]] }
                );
            }
        }

        await sheets.spreadsheets.values.batchUpdate({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            requestBody: { valueInputOption: 'USER_ENTERED', data: dU }
        });

        // =====================================================================
        // PHẦN 2: GHI VÀO BẢNG PHỤ QLY (ĐỌC CHUẨN SMART CHIP + TỰ TẠO KHUNG MỚI SÁT BỘ CUỐI)
        // =====================================================================
        let sheet2StatusMsg = "";
        try {
            const preferredTab2 = (info.loai && info.loai.toLowerCase().includes('manga')) ? 'MANGA' : 'MANHWA';
            const tabOrder2 = preferredTab2 === 'MANGA' ? ['MANGA', 'MANHWA'] : ['MANHWA', 'MANGA'];
            const targetDriveId = extractDriveId(info.linkDrive);
            const MIN_NEW_SERIES_ROWS = 5;

            const resMeta2 = await sheets.spreadsheets.get({
                spreadsheetId: SPREADSHEET_ID_2,
                fields: 'sheets(properties(sheetId,title,gridProperties),merges)'
            });
            const validTabs2 = tabOrder2.filter(t =>
                (resMeta2.data.sheets || []).some(s => s.properties.title === t)
            );
            if (validTabs2.length === 0) {
                throw new Error('Không tìm thấy tab MANHWA hoặc MANGA trên file Bảng Phụ QLY!');
            }

            // Đọc chi tiết cột B (bắt chuẩn cả text thường lẫn tên & link Drive bên trong Smart Chip)
            const resColBGrid = await sheets.spreadsheets.get({
                spreadsheetId: SPREADSHEET_ID_2,
                ranges: validTabs2.map(t => `${t}!B:B`),
                fields: 'sheets(properties(title),data.rowData.values(formattedValue,hyperlink,chipRuns))'
            });

            const loadedTabs2 = {};
            let foundTab2 = null;
            let blockStart = -1;
            let blockEnd = -1;

            for (const tabName of validTabs2) {
                const meta2 = resMeta2.data.sheets.find(s => s.properties.title === tabName);
                const gridSheet = (resColBGrid.data.sheets || []).find(s => s.properties.title === tabName);
                const gridRowsB = (gridSheet && gridSheet.data && gridSheet.data[0] && gridSheet.data[0].rowData) || [];

                const resWork2 = await sheets.spreadsheets.values.get({
                    spreadsheetId: SPREADSHEET_ID_2,
                    range: `${tabName}!A1:P5000`
                });
                const rows2 = resWork2.data.values || [];
                const merges2 = meta2.merges || [];
                const mergesB2 = merges2.filter(m => m.startColumnIndex === 1 && m.endColumnIndex === 2);

                const maxLen = Math.max(rows2.length, gridRowsB.length);
                const colBNames = new Array(maxLen).fill("");
                const colBDriveIds = new Array(maxLen).fill(null);

                for (let i = 0; i < maxLen; i++) {
                    const cellObj = gridRowsB[i] && gridRowsB[i].values && gridRowsB[i].values[0];
                    const txt = (cellObj && cellObj.formattedValue)
                        ? String(cellObj.formattedValue).trim()
                        : getCell(rows2[i], COL_S2.TRUYEN);
                    colBNames[i] = txt;

                    let uri = (cellObj && cellObj.hyperlink) || "";
                    if (!uri && cellObj && Array.isArray(cellObj.chipRuns)) {
                        for (const cr of cellObj.chipRuns) {
                            const chipUri = cr && cr.chip && cr.chip.richLinkProperties && cr.chip.richLinkProperties.uri;
                            if (chipUri) { uri = chipUri; break; }
                        }
                    }
                    if (uri) colBDriveIds[i] = extractDriveId(uri);
                }

                loadedTabs2[tabName] = { meta2, rows2, merges2, mergesB2, colBNames, colBDriveIds, maxLen };

                const isMatchRow = (idx) => {
                    if (colBNames[idx] && xoaRac(colBNames[idx]) === tenTruyenInput) return true;
                    if (targetDriveId && colBDriveIds[idx] && colBDriveIds[idx] === targetDriveId) return true;
                    return false;
                };

                // Ưu tiên 1: Khớp theo khối gộp cột B
                const matchedMergeB = mergesB2.find(m => isMatchRow(m.startRowIndex));
                if (matchedMergeB) {
                    foundTab2 = tabName;
                    blockStart = matchedMergeB.startRowIndex;
                    blockEnd = matchedMergeB.endRowIndex;
                    break;
                }

                // Ưu tiên 2: Khớp dòng đơn chưa gộp cột B
                let singleIdx = -1;
                for (let i = 2; i < maxLen; i++) {
                    if (isMatchRow(i)) {
                        singleIdx = i;
                        break;
                    }
                }
                if (singleIdx !== -1) {
                    foundTab2 = tabName;
                    blockStart = singleIdx;
                    blockEnd = singleIdx + 1;
                    break;
                }
            }

            const targetTab2 = foundTab2 || (loadedTabs2[preferredTab2] ? preferredTab2 : validTabs2[0]);
            const { meta2, rows2, merges2, mergesB2, colBNames, maxLen } = loadedTabs2[targetTab2];
            const sheetId2 = meta2.properties.sheetId;
            const gridRowCount2 = (meta2.properties.gridProperties && meta2.properties.gridProperties.rowCount) || maxLen;
            const isNewSeries2 = (foundTab2 === null);

            let targetRowIndices = [];
            let chapsToWrite = [...chapList];
            let newBlockStartRow = -1;
            let newBlockRowCount = 0;

            if (!isNewSeries2) {
                // TRƯỜNG HỢP 1: ĐÃ CÓ TÊN TRUYỆN TRÊN BẢNG PHỤ -> ĐIỀN VÀO Ô TRỐNG SẴN HOẶC NỚI KHUNG
                const existingChaps = new Set();
                let lastFilledRow = -1;
                for (let i = blockStart; i < blockEnd; i++) {
                    const cVal = getCell(rows2[i], COL_S2.CHAP);
                    if (cVal !== "") {
                        existingChaps.add(cVal.toLowerCase());
                        lastFilledRow = i;
                    }
                }
                chapsToWrite = chapList.filter(c => !existingChaps.has(String(c).trim().toLowerCase()));

                if (chapsToWrite.length > 0) {
                    const emptySlotRows = [];
                    const scanFrom = lastFilledRow !== -1 ? lastFilledRow + 1 : blockStart;
                    for (let i = scanFrom; i < blockEnd; i++) {
                        if (getCell(rows2[i], COL_S2.CHAP) === "") emptySlotRows.push(i);
                    }

                    const directCount = Math.min(chapsToWrite.length, emptySlotRows.length);
                    const needInsert = chapsToWrite.length - directCount;
                    targetRowIndices = emptySlotRows.slice(0, directCount);

                    if (needInsert > 0) {
                        const insertIdx = blockEnd;
                        const reqs2 = [];
                        const mergesToRestore = [];

                        [0, 1, 2].forEach(colIdx => {
                            const hitMerge = merges2.find(m =>
                                m.startColumnIndex === colIdx &&
                                m.endColumnIndex === colIdx + 1 &&
                                m.startRowIndex <= blockStart &&
                                m.endRowIndex >= blockEnd
                            );
                            if (hitMerge) {
                                reqs2.push({
                                    unmergeCells: {
                                        range: {
                                            sheetId: sheetId2,
                                            startRowIndex: hitMerge.startRowIndex,
                                            endRowIndex: hitMerge.endRowIndex,
                                            startColumnIndex: colIdx,
                                            endColumnIndex: colIdx + 1
                                        }
                                    }
                                });
                                mergesToRestore.push({
                                    startRowIndex: hitMerge.startRowIndex,
                                    endRowIndex: hitMerge.endRowIndex + needInsert,
                                    colIdx
                                });
                            } else if (colIdx === 1 && (blockEnd - blockStart + needInsert) > 1) {
                                mergesToRestore.push({
                                    startRowIndex: blockStart,
                                    endRowIndex: blockEnd + needInsert,
                                    colIdx: 1
                                });
                            }
                        });

                        if (insertIdx >= gridRowCount2) {
                            reqs2.push({ appendDimension: { sheetId: sheetId2, dimension: "ROWS", length: needInsert } });
                        } else {
                            reqs2.push({
                                insertDimension: {
                                    range: { sheetId: sheetId2, dimension: "ROWS", startIndex: insertIdx, endIndex: insertIdx + needInsert },
                                    inheritFromBefore: true
                                }
                            });
                        }

                        mergesToRestore.forEach(m => {
                            reqs2.push({
                                mergeCells: {
                                    range: {
                                        sheetId: sheetId2,
                                        startRowIndex: m.startRowIndex,
                                        endRowIndex: m.endRowIndex,
                                        startColumnIndex: m.colIdx,
                                        endColumnIndex: m.colIdx + 1
                                    },
                                    mergeType: "MERGE_COLUMNS"
                                }
                            });
                        });

                        await sheets.spreadsheets.batchUpdate({
                            spreadsheetId: SPREADSHEET_ID_2,
                            requestBody: { requests: reqs2 }
                        });

                        for (let k = 0; k < needInsert; k++) {
                            targetRowIndices.push(insertIdx + k);
                        }
                    }
                }
            } else {
                // TRƯỜNG HỢP 2: CHƯA CÓ TÊN TRUYỆN -> QUÉT TỪ TRÊN XUỐNG TẠO KHUNG MỚI SÁT NGAY BỘ CUỐI
                const occupied = new Uint8Array(maxLen);
                for (let i = 2; i < maxLen; i++) {
                    if (colBNames[i] !== "" || getCell(rows2[i], COL_S2.CHAP) !== "") {
                        occupied[i] = 1;
                    }
                }
                for (const m of mergesB2) {
                    if (colBNames[m.startRowIndex] !== "") {
                        const endR = Math.min(m.endRowIndex, maxLen);
                        for (let r = Math.max(2, m.startRowIndex); r < endR; r++) {
                            occupied[r] = 1;
                        }
                    }
                }

                // Dừng ngay khi gặp vùng trống 15 dòng liên tiếp để không bị rác cuối sheet kéo tuột xuống dưới
                let realLastRow2 = 1;
                let emptyStreak = 0;
                const STOP_GAP = Math.max(MIN_NEW_SERIES_ROWS, 15);

                for (let i = 2; i < maxLen; i++) {
                    if (occupied[i]) {
                        realLastRow2 = i;
                        emptyStreak = 0;
                    } else {
                        emptyStreak++;
                        if (emptyStreak >= STOP_GAP) break;
                    }
                }

                const startIdx = realLastRow2 + 1;
                const blockRows = Math.max(chapsToWrite.length, MIN_NEW_SERIES_ROWS);
                newBlockStartRow = startIdx;
                newBlockRowCount = blockRows;

                const reqs2 = [];
                const missingRows = (startIdx + blockRows) - gridRowCount2;
                if (missingRows > 0) {
                    reqs2.push({
                        appendDimension: {
                            sheetId: sheetId2,
                            dimension: "ROWS",
                            length: missingRows
                        }
                    });
                }

                for (const m of mergesB2) {
                    if (m.startRowIndex < startIdx + blockRows && m.endRowIndex > startIdx) {
                        reqs2.push({
                            unmergeCells: {
                                range: {
                                    sheetId: sheetId2,
                                    startRowIndex: m.startRowIndex,
                                    endRowIndex: m.endRowIndex,
                                    startColumnIndex: 1,
                                    endColumnIndex: 2
                                }
                            }
                        });
                    }
                }

                if (blockRows > 1) {
                    reqs2.push({
                        mergeCells: {
                            range: {
                                sheetId: sheetId2,
                                startRowIndex: startIdx,
                                endRowIndex: startIdx + blockRows,
                                startColumnIndex: 1,
                                endColumnIndex: 2
                            },
                            mergeType: "MERGE_COLUMNS"
                        }
                    });
                }

                reqs2.push({
                    repeatCell: {
                        range: {
                            sheetId: sheetId2,
                            startRowIndex: startIdx,
                            endRowIndex: startIdx + blockRows,
                            startColumnIndex: 1,
                            endColumnIndex: 2
                        },
                        cell: {
                            userEnteredFormat: {
                                horizontalAlignment: "CENTER",
                                verticalAlignment: "MIDDLE",
                                wrapStrategy: "WRAP",
                                textFormat: { bold: true, fontSize: 13 }
                            }
                        },
                        fields: "userEnteredFormat(horizontalAlignment,verticalAlignment,wrapStrategy,textFormat.bold,textFormat.fontSize)"
                    }
                });

                await sheets.spreadsheets.batchUpdate({
                    spreadsheetId: SPREADSHEET_ID_2,
                    requestBody: { requests: reqs2 }
                });

                for (let k = 0; k < chapsToWrite.length; k++) {
                    targetRowIndices.push(startIdx + k);
                }
            }

            // Điền tên truyện (kèm link Drive nếu tạo mới), số Chap (cột E) và Deadline (cột H)
            if (chapsToWrite.length > 0 && targetRowIndices.length > 0) {
                const dU2 = [];
                if (isNewSeries2) {
                    const safeTitle = String(info.tenGoc || '').replace(/"/g, '""');
                    const titleCellVal = (info.linkDrive && info.linkDrive.startsWith('http'))
                        ? `=HYPERLINK("${info.linkDrive}"; "${safeTitle}")`
                        : info.tenGoc;
                    dU2.push({ range: `${targetTab2}!B${newBlockStartRow + 1}`, values: [[titleCellVal]] });
                }

                for (let k = 0; k < chapsToWrite.length; k++) {
                    const rI2 = targetRowIndices[k] + 1;
                    const dlTy = formatDL(new Date(vn.getTime() + (k + 2) * 86400000));
                    dU2.push(
                        { range: `${targetTab2}!E${rI2}`, values: [[chapsToWrite[k]]] },
                        { range: `${targetTab2}!H${rI2}`, values: [[dlTy]] }
                    );
                }

                await sheets.spreadsheets.values.batchUpdate({
                    spreadsheetId: SPREADSHEET_ID_2,
                    requestBody: { valueInputOption: 'USER_ENTERED', data: dU2 }
                });

                const rowNumsStr = targetRowIndices.map(idx => idx + 1).join(', ');
                if (isNewSeries2) {
                    sheet2StatusMsg = `📋 **Bảng Phụ (${targetTab2}):** Chưa có tên truyện nên đã **tự động tạo khung mới** cho **${info.tenGoc}** (dòng **${newBlockStartRow + 1}–${newBlockStartRow + newBlockRowCount}**) và thêm **${chapsToWrite.length} chap** (dòng **${rowNumsStr}**).`;
                } else {
                    sheet2StatusMsg = `📋 **Bảng Phụ (${targetTab2}):** Đã tự động thêm **${chapsToWrite.length} chap** vào dòng **${rowNumsStr}**.`;
                }
            } else {
                sheet2StatusMsg = `📋 **Bảng Phụ (${targetTab2}):** Các chap này đã có sẵn trên bảng nên không cần thêm trùng.`;
            }
        } catch (e) {
            console.error('❌ [LỖI GHI BẢNG PHỤ QLY]:', e);
            sheet2StatusMsg = `⚠️ **LỖI CHƯA GHI ĐƯỢC VÀO BẢNG PHỤ (QLY):** ${e.message}`;
        }

        // =====================================================================
        // PHẦN 3: GỬI THÔNG BÁO DISCORD
        // =====================================================================
        let getTag = (str) => {
            if (!str) return "Chờ";
            return str.split(',').map(s => {
                let ten = s.trim();
                let id = nguocThanhVienMap[ten.toLowerCase()];
                return id ? `<@${id}>` : `**${ten}**`;
            }).join(', ');
        };
        let tagTransStr = transLeave ? `Trống (*${transLeave.name} nghỉ*)` : getTag(info.transChinh);
        let tagCleanStr = info.cleanChinh ? (cleanLeave ? `Trống (*${cleanLeave.name} nghỉ*)` : getTag(info.cleanChinh)) : "Chờ";
        let tagTypeStr = info.typeChinh ? (typeLeave ? `Trống (*${typeLeave.name} nghỉ*)` : getTag(info.typeChinh)) : "Chờ";
        let showDL = (f, l) => numChaps > 1 ? `${displayDL(f)} ➡️ ${displayDL(l)}` : `${displayDL(f)}`;

        let replyMsg = `🎉 **CẬP NHẬT CHAP MỚI** 🎉\n🎬 **${info.tenGoc}** vừa ra lò Chap: **${chapList.join(', ')}**!\n\n🎯 **GỌI TÊN NHẬN HÀNG:**\n- Trans: ${tagTransStr} (DL: **${showDL(dlFirstTr, dlLastTr)}**)\n- Clean: ${tagCleanStr} (DL: **${showDL(dlFirstCl, dlLastCl)}** - Cùng hạn Trans)\n- Type: ${tagTypeStr} (DL: **${showDL(dlFirstTy, dlLastTy)}** - Lệch 1 ngày)\n\n📥 *Vào **Meowtime Tool → Tab 5 (Deadline)** để tải RAW / CLEAN về máy!*\n*(Đã thêm ${numChaps} chap vào hệ thống)*`;

        await guiThongBaoDiscord(CONFIG.CHANNEL_NEW_CHAP, replyMsg);
        return { success: true, message: replyMsg + (sheet2StatusMsg ? `\n\n${sheet2StatusMsg}` : '') };
    } catch (err) {
        return { success: false, message: '❌ Lỗi thêm chap mới: ' + err.message };
    }
});


// --- NỘP SẢN PHẨM CHO QC (TAB 8) & FIX (TAB 1) ---
ipcMain.handle('nopsanpham', async (event, payload) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const discordId = String(payload.discordId || '').replace(/['"\s]/g, '');
        const bietDanh = thanhVienMap[discordId];
        if (!bietDanh) return { success: false, message: 'Lỗi: ID Discord chưa được đăng ký!' };

        const tenTruyenInput = xoaRac(payload.truyen || payload.tentruyen);
        const chapInput = String(payload.chap || '').trim();
        const rawRole = String(payload.role || payload.vitri || '').toUpperCase();
        const viTriInput = rawRole === 'EDIT_FULL' ? 'EDIT' : rawRole;
        let linkInput = payload.link ? String(payload.link).trim() : '';
        const noteInput = payload.note ? String(payload.note).trim() : '';
        const zipFilePath = payload.filePath || '';

        const thongTin = thongTinMap[tenTruyenInput];
        if (!thongTin) return { success: false, message: '❌ Không tìm thấy thông tin truyện.' };

        let msgUpload = "";
        if (!linkInput && !zipFilePath) return { success: false, message: '❌ Vui lòng dán Link Drive hoặc chọn File Zip!' };
        if (linkInput && !linkInput.startsWith('http')) return { success: false, message: '❌ Link phải bắt đầu bằng http!' };

        const parentFolderId = extractDriveId(thongTin.linkDrive);
        if (!parentFolderId) return { success: false, message: '❌ Cột "Link Drive" của truyện này đang trống hoặc không hợp lệ.' };

        const { uploadDrive, accNum } = getUploadDrive();
        let chapFolderId, roleFolderId, roleFolderLink;
        const chapFolderName = `${chapInput}`;
        const roleFolderName = viTriInput === 'QC' ? 'QC' : (viTriInput === 'FIX' ? 'FIX' : viTriInput.toUpperCase());

        try {
            const chapSearch = await uploadDrive.files.list({
                q: `'${parentFolderId}' in parents and name = '${chapFolderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
                fields: 'files(id)'
            });
            if (chapSearch.data.files && chapSearch.data.files.length > 0) {
                chapFolderId = chapSearch.data.files[0].id;
            } else {
                const folder = await uploadDrive.files.create({
                    resource: { name: chapFolderName, mimeType: 'application/vnd.google-apps.folder', parents: [parentFolderId] },
                    fields: 'id'
                });
                chapFolderId = folder.data.id;
            }

            const roleSearch = await uploadDrive.files.list({
                q: `'${chapFolderId}' in parents and name = '${roleFolderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
                fields: 'files(id, webViewLink)'
            });
            if (roleSearch.data.files && roleSearch.data.files.length > 0) {
                roleFolderId = roleSearch.data.files[0].id;
                roleFolderLink = roleSearch.data.files[0].webViewLink;
            } else {
                const folderRole = await uploadDrive.files.create({
                    resource: { name: roleFolderName, mimeType: 'application/vnd.google-apps.folder', parents: [chapFolderId] },
                    fields: 'id, webViewLink'
                });
                roleFolderId = folderRole.data.id;
                roleFolderLink = folderRole.data.webViewLink;
            }
        } catch (err) {
            return { success: false, message: `❌ Lỗi truy cập/tạo folder Drive: ${err.message}` };
        }

        if (zipFilePath) {
            try {
                const fileName = path.basename(zipFilePath);
                await uploadDrive.files.create({
                    requestBody: { name: fileName, parents: [roleFolderId] },
                    media: { mimeType: 'application/zip', body: fs.createReadStream(zipFilePath) }
                });
                msgUpload = `✅ **NỘP SẢN PHẨM THÀNH CÔNG!**\n🤖 Đã tải **${fileName}** vào thư mục **${roleFolderName}**.\n🛡️ *(Acc Upload #${accNum})*\n🔗 Link: ${roleFolderLink}`;
            } catch (err) {
                return { success: false, message: `❌ Lỗi tải file zip: ${err.message}` };
            }
        } else if (linkInput) {
            const sourceFolderId = extractDriveId(linkInput);
            if (!sourceFolderId) return { success: false, message: '❌ Link Folder Drive không hợp lệ.' };
            let filesToCopy = [], sucC = 0, pt = null;
            try {
                do {
                    const res = await uploadDrive.files.list({
                        q: `'${sourceFolderId}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`,
                        fields: 'nextPageToken, files(id, name)',
                        pageToken: pt
                    });
                    filesToCopy = filesToCopy.concat(res.data.files);
                    pt = res.data.nextPageToken;
                } while (pt);

                if (filesToCopy.length === 0) {
                    return { success: false, message: `⚠️ Folder nguồn trống hoặc chưa mở quyền xem.\n🔗 Link đích: ${roleFolderLink}` };
                }

                for (let idx = 0; idx < filesToCopy.length; idx++) {
                    const f = filesToCopy[idx];
                    if (mainWindow) {
                        mainWindow.webContents.send('copy-progress', { current: idx + 1, total: filesToCopy.length });
                    }
                    try {
                        await uploadDrive.files.copy({ fileId: f.id, requestBody: { parents: [roleFolderId], name: f.name } });
                        sucC++;
                    } catch (e) {}
                    await new Promise(r => setTimeout(r, 200));
                }
                msgUpload = `✅ **NỘP SẢN PHẨM THÀNH CÔNG!**\n🤖 Đã COPY xong **${sucC}/${filesToCopy.length}** file vào **${roleFolderName}**.\n🛡️ *(Acc Upload #${accNum})*\n🔗 Link: ${roleFolderLink}`;
            } catch (e) {
                return { success: false, message: '❌ Lỗi quét file trên Drive.' };
            }
        }

        if (viTriInput === 'FIX') {
            msgUpload = `🔧 **ĐÃ FIX XONG:** Đã nộp sản phẩm vào thư mục **FIX** cho **${thongTin.tenGoc} - Chap ${chapInput}**.\n🔗 Link: ${roleFolderLink}`;
        }

        if (viTriInput === 'QC') {
            // 1. Gắn link & tô màu Bảng Phụ QLY
            try {
                const preferredTab = (thongTin.loai && thongTin.loai.toLowerCase().includes('manga')) ? 'MANGA' : 'MANHWA';
                const tabOrder = preferredTab === 'MANGA' ? ['MANGA', 'MANHWA'] : ['MANHWA', 'MANGA'];
                const resSheet2 = await sheets.spreadsheets.get({
                    spreadsheetId: SPREADSHEET_ID_2,
                    fields: 'sheets(properties(sheetId,title),merges)'
                });

                let foundTab = null, targetRow = -1, currentDlStr = "";
                for (const tabName of tabOrder) {
                    const s2Data = resSheet2.data.sheets.find(s => s.properties.title === tabName);
                    if (!s2Data) continue;
                    const resWork2 = await sheets.spreadsheets.values.get({
                        spreadsheetId: SPREADSHEET_ID_2,
                        range: `${tabName}!A1:P5000`
                    });
                    const rows2 = resWork2.data.values || [];
                    const seriesNames2 = buildSeriesNameArray(rows2, s2Data.merges, COL_S2.TRUYEN, COL_S2.CHAP);

                    for (let i = 2; i < rows2.length; i++) {
                        const r = rows2[i] || [];
                        if (seriesNames2[i] && xoaRac(seriesNames2[i]) === tenTruyenInput && getCell(r, COL_S2.CHAP).toLowerCase() === chapInput.toLowerCase()) {
                            foundTab = tabName;
                            targetRow = i;
                            currentDlStr = getCell(r, COL_S2.DEADLINE);
                            break;
                        }
                    }
                    if (targetRow !== -1) break;
                }

                if (targetRow !== -1 && foundTab) {
                    let linkGon = `=HYPERLINK("${roleFolderLink}"; "Chap ${chapInput}")`;
                    let updateValues = [{ range: `${foundTab}!F${targetRow + 1}`, values: [[linkGon]] }];
                    if (noteInput !== '') updateValues.push({ range: `${foundTab}!J${targetRow + 1}`, values: [[noteInput]] });

                    await sheets.spreadsheets.values.batchUpdate({
                        spreadsheetId: SPREADSHEET_ID_2,
                        requestBody: { valueInputOption: 'USER_ENTERED', data: updateValues }
                    });

                    let vnToday = layNgayVN(), noteText = "", isLate = false;
                    let pureDlStr = currentDlStr.split(' ')[0];
                    let dlDate = parseDL(pureDlStr, vnToday);
                    if (dlDate) {
                        let diffTime = vnToday.getTime() - dlDate.getTime();
                        if (diffTime > 0) {
                            let d = Math.floor(Math.floor(diffTime / 1000) / 86400);
                            if (d > 0) { isLate = true; noteText = `Trễ ${d} ngày`; }
                            else noteText = "Đúng hạn";
                        } else noteText = "Đúng hạn";
                    } else noteText = pureDlStr || "Đúng hạn";

                    if (isLate) {
                        let bD = bankDataMap[discordId];
                        if (bD) {
                            bD.treDL += 1;
                            await sheets.spreadsheets.values.update({
                                spreadsheetId: CONFIG.SPREADSHEET_ID,
                                range: `Thanh_Vien!${colIndexToLetter(COL_TV.TRE_DL)}${bD.row}`,
                                valueInputOption: 'USER_ENTERED',
                                requestBody: { values: [[bD.treDL]] }
                            });
                        }
                    }

                    let s2SheetData = resSheet2.data.sheets.find(s => s.properties.title === foundTab);
                    if (s2SheetData) {
                        let bgColor = isLate ? { red: 0.957, green: 0.8, blue: 0.8 } : { red: 0.85, green: 0.917, blue: 0.827 };
                        await sheets.spreadsheets.batchUpdate({
                            spreadsheetId: SPREADSHEET_ID_2,
                            requestBody: {
                                requests: [{
                                    repeatCell: {
                                        range: { sheetId: s2SheetData.properties.sheetId, startRowIndex: targetRow, endRowIndex: targetRow + 1, startColumnIndex: 4, endColumnIndex: 5 },
                                        cell: { userEnteredFormat: { backgroundColor: bgColor } },
                                        fields: "userEnteredFormat.backgroundColor"
                                    }
                                }]
                            }
                        });
                    }
                    msgUpload += `\n📌 Đã gắn link Bảng Quản Lý (${foundTab}): **${isLate ? "🔴 " + noteText : "🟢 Đúng hạn"}**`;
                    if (noteInput) msgUpload += `\n📝 Ghi chú: ${noteInput}`;
                }
            } catch (errS2) {
                msgUpload += `\n⚠️ Lỗi cập nhật Bảng Phụ: ${errS2.message}`;
            }

            // 2. Tự động tick checkbox cột S (QC) trên Bang_Lam_Viec
            try {
                const [resWorkMain, resSheetMain] = await Promise.all([
                    sheets.spreadsheets.values.get({ spreadsheetId: CONFIG.SPREADSHEET_ID, range: 'Bang_Lam_Viec!A1:S5000' }),
                    sheets.spreadsheets.get({ spreadsheetId: CONFIG.SPREADSHEET_ID, fields: 'sheets(properties(sheetId,title),merges)' })
                ]);
                const mainRows = resWorkMain.data.values || [];
                const mainSheetMeta = resSheetMain.data.sheets.find(s => s.properties.title === 'Bang_Lam_Viec');
                const seriesNamesMain = buildSeriesNameArray(mainRows, mainSheetMeta ? mainSheetMeta.merges : [], COL.TRUYEN, COL.CHAP);
                const normChapKey = chapInput.toLowerCase().trim();
                let qcRowIndex = -1;

                for (let i = 1; i < mainRows.length; i++) {
                    if (seriesNamesMain[i] && xoaRac(seriesNamesMain[i]) === tenTruyenInput) {
                        const cVal = getCell(mainRows[i], COL.CHAP).toLowerCase().trim();
                        if (cVal === normChapKey) {
                            qcRowIndex = i + 1;
                            break;
                        }
                    }
                }

                if (qcRowIndex !== -1) {
                    const qcColLetter = colIndexToLetter(COL.DONE_QC);
                    await sheets.spreadsheets.values.update({
                        spreadsheetId: CONFIG.SPREADSHEET_ID,
                        range: `Bang_Lam_Viec!${qcColLetter}${qcRowIndex}`,
                        valueInputOption: 'USER_ENTERED',
                        requestBody: { values: [[true]] }
                    });
                    msgUpload += `\n☑️ Đã tự động tick **QC (Cột S — Dòng ${qcRowIndex})** trên Bảng Làm Việc!`;
                } else {
                    msgUpload += `\n⚠️ Không tìm thấy dòng **${thongTin.tenGoc} - Chap ${chapInput}** trên Bang_Lam_Viec để tick cột S.`;
                }
            } catch (errTick) {
                msgUpload += `\n⚠️ Lỗi tự tick cột S trên Bang_Lam_Viec: ${errTick.message}`;
            }
        }

        let targetChannel = CONFIG.CHANNEL_DONE_EDIT;
        if (viTriInput === 'TRANS') targetChannel = CONFIG.CHANNEL_DONE_TRANS;
        else if (viTriInput === 'QC') targetChannel = CONFIG.CHANNEL_DONE_QC;
        else if (viTriInput === 'FIX') targetChannel = CONFIG.CHANNEL_DONE_FIX || '1492185759971672204';

        await guiThongBaoDiscord(targetChannel, `📦 <@${discordId}> (**${bietDanh}**) vừa nộp sản phẩm **[${viTriInput}]** truyện **${thongTin.tenGoc} - Chap ${chapInput}**:\n` + msgUpload);
        return { success: true, message: msgUpload };
    } catch (err) {
        return { success: false, message: '❌ Lỗi nộp sản phẩm: ' + err.message };
    }
});

// --- TAB 3: NHẬN VIỆC RANDOM & KHO HÀNG DROP ---
ipcMain.handle('nhanviec', async (event, payload) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const discordId = String(payload.discordId || '').replace(/['"\s]/g, '');
        const bietDanh = thanhVienMap[discordId];
        if (!bietDanh) return { success: false, message: 'Lỗi: ID Discord chưa được đăng ký!' };

        const viTri = String(payload.role || payload.vitri || '').toUpperCase();
        const loai = String(payload.loai || 'all').toLowerCase();
        const soLuong = parseInt(payload.soluong) || 1;

        let bData = bankDataMap[discordId];
        let userRole = bData ? (bData.role || '').toLowerCase() : '';
        if (userRole.includes('edit') && viTri === 'CLEAN') {
            return { success: false, message: `❌ Sếp mang role **Edit Full** thì không được bốc lẻ **Clean** đâu nhé (chỉ được bốc lẻ Type hoặc Edit Full để tránh tồn kho)!` };
        }

        const resWork = await sheets.spreadsheets.values.get({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            range: 'Bang_Lam_Viec!A1:Z5000'
        });
        const rows = resWork.data.values || [];
        let runningTruyen = "";
        let allAvailableJobs = [];
        let poolTypeOnlyForEditFull = [];
        let newDl = formatDL(new Date(layNgayVN().getTime() + 24 * 3600 * 1000));

        for (let i = 1; i < rows.length; i++) {
            let r = rows[i] || [];
            if (getCell(r, 0) !== "") runningTruyen = getCell(r, 0);
            else if (getCell(r, 1) === "" && getCell(r, 3) === "" && getCell(r, 8) === "" && getCell(r, 13) === "") runningTruyen = "";

            if (!runningTruyen || getCell(r, COL.CHAP) === "") continue;
            const thongTin = thongTinMap[xoaRac(runningTruyen)];
            if (!thongTin) continue;
            if (loai !== 'all' && (!thongTin.loai || !thongTin.loai.toLowerCase().includes(loai))) continue;

            let chap = getCell(r, COL.CHAP);
            let isDoneTrans = ['true', 'x'].includes(getCell(r, COL.DONE_TRANS).toLowerCase());
            let isDoneClean = ['true', 'x'].includes(getCell(r, COL.DONE_CLEAN).toLowerCase());
            let isDoneType  = ['true', 'x'].includes(getCell(r, COL.DONE_TYPE).toLowerCase());

            if (viTri.startsWith('TRANS')) {
                if (getCell(r, COL.TRANS) !== "" || isDoneTrans) continue;
                let reqLang = "";
                if (viTri === 'TRANS_HÀN') reqLang = "hàn";
                else if (viTri === 'TRANS_ANH') reqLang = "anh";
                else if (viTri === 'TRANS_TRUNG') reqLang = "trung";
                else if (viTri === 'TRANS_NHẬT') reqLang = "nhật";

                let jobLang = (thongTin.ngonNgu || "").toLowerCase();
                let normTen = xoaRac(runningTruyen);
                if (normTen === 'oneshot' || normTen === 'dj') {
                    let cStr = chap.toLowerCase();
                    if (cStr.includes('hàn') || cStr.includes('han')) jobLang = 'hàn';
                    else if (cStr.includes('anh')) jobLang = 'anh';
                    else if (cStr.includes('trung')) jobLang = 'trung';
                    else if (cStr.includes('nhật') || cStr.includes('nhat')) jobLang = 'nhật';
                }

                if (!reqLang || jobLang === reqLang) {
                    allAvailableJobs.push({ rI: i + 1, truyen: runningTruyen, chap: chap, roles: ['TRANS'], luong: [thongTin.luongTrans || 0], dls: [newDl] });
                }
            } else if (viTri === 'CLEAN') {
                if (getCell(r, COL.CLEAN) === "" && !isDoneClean) {
                    allAvailableJobs.push({ rI: i + 1, truyen: runningTruyen, chap: chap, roles: ['CLEAN'], luong: [thongTin.luongClean || 0], dls: [newDl] });
                }
            } else if (viTri === 'TYPE') {
                if (getCell(r, COL.TYPE) === "" && !isDoneType && isDoneTrans && isDoneClean) {
                    allAvailableJobs.push({ rI: i + 1, truyen: runningTruyen, chap: chap, roles: ['TYPE'], luong: [thongTin.luongType || 0], dls: [newDl] });
                }
            } else if (viTri === 'EDIT_FULL') {
                let cClean = getCell(r, COL.CLEAN);
                let cType = getCell(r, COL.TYPE);
                if (isDoneClean && isDoneTrans && cType === "" && !isDoneType) {
                    poolTypeOnlyForEditFull.push({ rI: i + 1, truyen: runningTruyen, chap: chap, roles: ['TYPE'], luong: [thongTin.luongType || 0], dls: [newDl] });
                } else if (cClean === "" && cType === "" && !isDoneClean && !isDoneType && isDoneTrans) {
                    allAvailableJobs.push({ rI: i + 1, truyen: runningTruyen, chap: chap, roles: ['CLEAN', 'TYPE'], luong: [thongTin.luongClean || 0, thongTin.luongType || 0], dls: [newDl, newDl] });
                }
            }
        }

        let isRedirectedToType = false;
        if (viTri === 'EDIT_FULL' && poolTypeOnlyForEditFull.length > 0) {
            allAvailableJobs = poolTypeOnlyForEditFull;
            isRedirectedToType = true;
        }

        if (allAvailableJobs.length === 0) {
            return { success: false, message: `❌ Hết hàng rồi sếp ơi! Hiện không có job **${viTri}** (${loai}) nào đang trống.` };
        }

        let groupedJobs = {};
        for (let job of allAvailableJobs) {
            if (!groupedJobs[job.truyen]) groupedJobs[job.truyen] = [];
            groupedJobs[job.truyen].push(job);
        }

        let jobsFound = [];
        let seriesKeys = Object.keys(groupedJobs);
        for (let i = seriesKeys.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [seriesKeys[i], seriesKeys[j]] = [seriesKeys[j], seriesKeys[i]];
        }

        let currentIndex = 0;
        while (jobsFound.length < soLuong && seriesKeys.length > 0) {
            let key = seriesKeys[currentIndex];
            let job = groupedJobs[key].shift();
            jobsFound.push(job);
            if (groupedJobs[key].length === 0) seriesKeys.splice(currentIndex, 1);
            else currentIndex++;
            if (currentIndex >= seriesKeys.length) currentIndex = 0;
        }

        let dU = [], rD = [];
        for (let job of jobsFound) {
            job.roles.forEach((role, idx) => {
                dU.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL[role])}${job.rI}`, values: [[bietDanh]] });
                dU.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL['LUONG_' + role])}${job.rI}`, values: [[job.luong[idx]]] });
                if (job.dls[idx]) dU.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL['DL_' + role])}${job.rI}`, values: [[job.dls[idx]]] });
            });
            let roleName = job.roles.length === 2 ? 'EDIT FULL' : job.roles[0];
            let dlDisplay = job.dls[0] ? displayDL(job.dls[0]) : "Chưa có hạn";
            rD.push(`- **[${roleName}]** ${job.truyen} (Chap ${job.chap})\n  ⏰ Hạn chót: **${dlDisplay}**`);
        }

        await sheets.spreadsheets.values.batchUpdate({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            requestBody: { valueInputOption: 'USER_ENTERED', data: dU }
        });

        let replyMsg = `✅ **BỐC VIỆC THÀNH CÔNG (${bietDanh}):**\n${rD.join('\n')}\n\n📥 Vào **Tab 5 (Deadline)** để tải tài liệu về máy làm việc nhé!`;
        if (isRedirectedToType) {
            replyMsg = `⚠️ **HỆ THỐNG ĐIỀU HƯỚNG:** Đang có chap tồn kho Type, sếp được đẩy sang nhận Type để giải quyết hàng tồn nhé!\n\n` + replyMsg;
        }
        await guiThongBaoDiscord(CONFIG.CHANNEL_NHAN_DEADLINE, `🎲 <@${discordId}> (**${bietDanh}**) vừa bốc việc:\n${rD.join('\n')}`);
        return { success: true, message: replyMsg };
    } catch (err) {
        return { success: false, message: '❌ Lỗi bốc việc: ' + err.message };
    }
});

ipcMain.handle('get-dropped-tasks', async () => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const resWork = await sheets.spreadsheets.values.get({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            range: 'Bang_Lam_Viec!A1:Z5000'
        });
        const rows = resWork.data.values || [];
        let droppedList = [];
        let runningTruyen = "";

        for (let i = 1; i < rows.length; i++) {
            let r = rows[i] || [];
            if (getCell(r, 0) !== "") runningTruyen = getCell(r, 0);
            else if (!getCell(r, 1) && !getCell(r, 3) && !getCell(r, 8) && !getCell(r, 13)) runningTruyen = "";
            if (!runningTruyen) continue;

            let chap = getCell(r, COL.CHAP);
            if (!chap) continue;

            ROLES.forEach(role => {
                let worker = getCell(r, COL[role]);
                let doneVal = getCell(r, COL[`DONE_${role}`]).toLowerCase();
                if (worker === "" && doneVal !== 'true' && doneVal !== 'x') {
                    droppedList.push({
                        id: `${xoaRac(runningTruyen).substring(0, 50)}_${String(chap).toLowerCase().trim()}_${role.toLowerCase()}_${i + 1}`,
                        rowIndex: i + 1,
                        role: role,
                        truyenRaw: runningTruyen,
                        chap: chap,
                        dlStr: getCell(r, COL[`DL_${role}`]) || 'Chưa có'
                    });
                }
            });
        }

        global.currentDropList = droppedList;
        return { success: true, tasks: droppedList };
    } catch (err) {
        return { success: false, message: '❌ Lỗi quét kho Drop: ' + err.message };
    }
});

ipcMain.handle('nhan-drop', async (event, { discordId, selectedIds }) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const cleanId = String(discordId || '').replace(/['"\s]/g, '');
        const bietDanh = thanhVienMap[cleanId];
        if (!bietDanh) return { success: false, message: 'Lỗi: ID Discord chưa được đăng ký!' };

        let pool = (global.currentDropList && global.currentDropList.length > 0) ? global.currentDropList : global.droppedPool;
        let pickedRaw = pool.filter(t => (selectedIds || []).includes(t.id));

        if (pickedRaw.length === 0) {
            return { success: false, message: '❌ Không tìm thấy dữ liệu chap trong kho Drop! Vui lòng bấm quét lại.' };
        }

        let dlStr = formatDL(new Date(layNgayVN().getTime() + 24 * 3600 * 1000));
        let dataToUpdateJob = [], resultStrs = [];

        for (let p of pickedRaw) {
            let tInfo = thongTinMap[xoaRac(p.truyenRaw)] || {};
            let salaryVal = p.role === 'TRANS' ? (tInfo.luongTrans || 0) : (p.role === 'CLEAN' ? (tInfo.luongClean || 0) : (tInfo.luongType || 0));

            dataToUpdateJob.push(
                { range: `Bang_Lam_Viec!${colIndexToLetter(COL[p.role])}${p.rowIndex}`, values: [[bietDanh]] },
                { range: `Bang_Lam_Viec!${colIndexToLetter(COL['LUONG_' + p.role])}${p.rowIndex}`, values: [[salaryVal]] },
                { range: `Bang_Lam_Viec!${colIndexToLetter(COL['DL_' + p.role])}${p.rowIndex}`, values: [[dlStr]] }
            );
            resultStrs.push(`- **[${p.role}]** ${p.truyenRaw} (Chap ${p.chap})`);
        }

        await sheets.spreadsheets.values.batchUpdate({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            requestBody: { valueInputOption: 'USER_ENTERED', data: dataToUpdateJob }
        });

        let notifyMsg = `⚡ <@${cleanId}> (**${bietDanh}**) vừa hốt thành công các job Drop:\n${resultStrs.join('\n')}\n📅 Hạn DL mới: **${displayDL(dlStr)}**`;
        await guiThongBaoDiscord(CONFIG.CHANNEL_NHAN_DEADLINE, notifyMsg);

        return {
            success: true,
            message: `✅ **${bietDanh}** đã hốt thành công:\n${resultStrs.join('\n')}\n📅 Hạn DL mới: **${displayDL(dlStr)}**\n\n📥 Vào **Tab 5 (Deadline)** để tải tài liệu về máy!`
        };
    } catch (err) {
        return { success: false, message: '❌ Lỗi nhận hàng Drop: ' + err.message };
    }
});

// --- TAB 4: XIN NGHỈ PHÉP ---
ipcMain.handle('xinnghi', async (event, payload) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const discordId = String(payload.discordId || '').replace(/['"\s]/g, '');
        const bietDanh = thanhVienMap[discordId];
        let bData = bankDataMap[discordId];
        if (!bietDanh || !bData) return { success: false, message: 'Lỗi: ID Discord chưa được đăng ký!' };

        const soNgay = parseInt(payload.soNgay || payload.songay) || 1;
        const lyDo = payload.lyDo || payload.lydo || '';
        const droppedListFromUI = payload.droppedTasks || payload.taskIds || [];

        let vnToday = layNgayVN();
        let nghiDate = new Date(vnToday.getTime() + soNgay * 24 * 3600 * 1000);
        let ngayVe = layChuoiNgay(nghiDate);

        await sheets.spreadsheets.values.update({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            range: `Thanh_Vien!${colIndexToLetter(COL_TV.NGHI)}${bData.row}`,
            valueInputOption: 'USER_ENTERED',
            requestBody: { values: [[ngayVe]] }
        });
        bData.nghi = ngayVe;

        const resWork = await sheets.spreadsheets.values.get({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            range: 'Bang_Lam_Viec!A1:Z5000'
        });
        let rowMap = buildRowMap(resWork.data.values || []);
        let dU = [], droppedTasks = [];

        for (let t of droppedListFromUI) {
            let taskObj = typeof t === 'object' ? t : rowMap[t];
            if (!taskObj) continue;
            let rI = rowMap[`${xoaRac(taskObj.truyenRaw).substring(0, 50)}_${String(taskObj.chap).toLowerCase().trim()}`] || taskObj.rowIndex;

            droppedTasks.push({
                id: taskObj.id, rowIndex: rI, role: taskObj.role,
                truyenRaw: taskObj.truyenRaw, chap: taskObj.chap,
                leaveInfo: { name: bietDanh, date: ngayVe }
            });

            dU.push(
                { range: `Bang_Lam_Viec!${colIndexToLetter(COL[taskObj.role])}${rI}`, values: [[""]] },
                { range: `Bang_Lam_Viec!${colIndexToLetter(COL['LUONG_' + taskObj.role])}${rI}`, values: [[""]] },
                { range: `Bang_Lam_Viec!${colIndexToLetter(COL['DL_' + taskObj.role])}${rI}`, values: [[""]] },
                { range: `Bang_Lam_Viec!${colIndexToLetter(COL[`NOTE_${taskObj.role}`])}${rI}`, values: [[""]] }
            );
        }

        if (dU.length > 0) {
            await sheets.spreadsheets.values.batchUpdate({
                spreadsheetId: CONFIG.SPREADSHEET_ID,
                requestBody: { valueInputOption: 'USER_ENTERED', data: dU }
            });
            global.droppedPool.push(...droppedTasks);
        }

        if (droppedTasks.length > 0 && CONFIG.CHANNEL_NHUONG_CHAP) {
            let msgNhuong = `📢 **CÓ HÀNG DROP TỪ THẦU CỨNG!** 📢\n<@${discordId}> (**${bietDanh}**) đã xin nghỉ phép đến ${ngayVe} và nhượng lại:\n`;
            droppedTasks.forEach(t => { msgNhuong += `- **[${t.role}]** ${t.truyenRaw} (Chap ${t.chap})\n`; });
            await guiThongBaoDiscord(CONFIG.CHANNEL_NHUONG_CHAP, msgNhuong);
        }

        if (CONFIG.CHANNEL_XIN_NGHI) {
            const bossTag = CONFIG.ID_ROLE_BOSS ? `<@&${String(CONFIG.ID_ROLE_BOSS).trim()}> ` : '';
            let msgXinNghi = `🏖️ ${bossTag}**ĐƠN XIN NGHỈ PHÉP** 🏖️\n` +
                             `👤 **Nhân sự:** <@${discordId}> (**${bietDanh}**)\n` +
                             `⏳ **Thời gian:** Xin nghỉ ${soNgay} ngày (Dự kiến quay lại: **${ngayVe}**)\n` +
                             `📝 **Lý do:** ${lyDo || 'Không có'}\n` +
                             `📦 **Số chap nhượng lại (Drop):** ${droppedTasks.length} chap`;
            await guiThongBaoDiscord(CONFIG.CHANNEL_XIN_NGHI, msgXinNghi);
        }
        return {
            success: true,
            message: `🏖️ ✅ Đã chốt đơn nghỉ phép cho **${bietDanh}** đến **${ngayVe}**!\n📦 Đã nhượng **${droppedTasks.length} chap** ra kho hàng Drop.`
        };
    } catch (err) {
        return { success: false, message: '❌ Lỗi xin nghỉ: ' + err.message };
    }
});

// --- TAB 6: DỜI DEADLINE ---
ipcMain.handle('doidl', async (event, payload) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const discordId = String(payload.discordId || '').replace(/['"\s]/g, '');
        const bietDanh = thanhVienMap[discordId];
        if (!bietDanh) return { success: false, message: 'Lỗi: ID Discord chưa được đăng ký!' };

        const soNgay = parseInt(payload.soNgayDoi || payload.soNgay || payload.songay) || 1;
        const rawList = payload.selectedTasks || payload.taskIds || [];
        const targetValues = rawList.map(item => typeof item === 'string' ? item : item.id);

        if (targetValues.length === 0) return { success: false, message: '⚠️ Hãy tick chọn ít nhất 1 chap để dời hạn!' };

        const resWork = await sheets.spreadsheets.values.get({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            range: 'Bang_Lam_Viec!A1:Z5000'
        });
        let rowMap = buildRowMap(resWork.data.values || []);
        let vnToday = layNgayVN();
        let dU = [], rD = [];
        let manualType = new Set(), delayedSet = new Set();

        for (let v of targetValues) {
            let t = rowMap[v];
            if (t) manualType.add(`${t.role}_${t.rowIndex}`);
        }

        for (let v of targetValues) {
            let target = rowMap[v];
            if (!target) continue;
            const { rowIndex: rI, r, truyenRaw, chap, role } = target;
            let dlStr = getCell(r, COL[`DL_${role}`]);
            let newDl = "";
            if (dlStr) {
                let dD = parseDL(dlStr, vnToday);
                if (dD) {
                    dD.setTime(dD.getTime() + soNgay * 86400000);
                    newDl = formatDL(dD);
                    dU.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL[`DL_${role}`])}${rI}`, values: [[newDl]] });
                }
            }
            rD.push(`- **[${role}]** ${truyenRaw} (C.${chap}): ➡️ **${displayDL(newDl)}**`);

            if (role === 'TRANS') {
                if (!manualType.has(`CLEAN_${rI}`) && !delayedSet.has(`CLEAN_${rI}`)) {
                    delayedSet.add(`CLEAN_${rI}`);
                    let dlC = getCell(r, COL.DL_CLEAN);
                    if (dlC) {
                        let dDc = parseDL(dlC, vnToday);
                        if (dDc) {
                            dDc.setTime(dDc.getTime() + soNgay * 86400000);
                            dU.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL.DL_CLEAN)}${rI}`, values: [[formatDL(dDc)]] });
                            rD.push(`  ↳ *(Kéo theo)* **[CLEAN]**`);
                        }
                    }
                }
                if (!manualType.has(`TYPE_${rI}`) && !delayedSet.has(`TYPE_${rI}`)) {
                    delayedSet.add(`TYPE_${rI}`);
                    let dlT = getCell(r, COL.DL_TYPE);
                    if (dlT) {
                        let dDt = parseDL(dlT, vnToday);
                        if (dDt) {
                            dDt.setTime(dDt.getTime() + soNgay * 86400000);
                            dU.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL.DL_TYPE)}${rI}`, values: [[formatDL(dDt)]] });
                            rD.push(`  ↳ *(Kéo theo)* **[TYPE]**`);
                        }
                    }
                }
            } else if (role === 'CLEAN') {
                if (!manualType.has(`TYPE_${rI}`) && !delayedSet.has(`TYPE_${rI}`)) {
                    delayedSet.add(`TYPE_${rI}`);
                    let dlT = getCell(r, COL.DL_TYPE);
                    if (dlT) {
                        let dDt = parseDL(dlT, vnToday);
                        if (dDt) {
                            dDt.setTime(dDt.getTime() + soNgay * 86400000);
                            dU.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL.DL_TYPE)}${rI}`, values: [[formatDL(dDt)]] });
                            rD.push(`  ↳ *(Kéo theo)* **[TYPE]**`);
                        }
                    }
                }
            }
        }

        let bD = bankDataMap[discordId];
        if (bD) {
            bD.doiDL += targetValues.length;
            dU.push({ range: `Thanh_Vien!${colIndexToLetter(COL_TV.DOI_DL)}${bD.row}`, values: [[bD.doiDL]] });
        }

        if (dU.length > 0) {
            await sheets.spreadsheets.values.batchUpdate({
                spreadsheetId: CONFIG.SPREADSHEET_ID,
                requestBody: { valueInputOption: 'USER_ENTERED', data: dU }
            });
        }
        await guiThongBaoDiscord(CONFIG.CHANNEL_DOI_DL, `⏰ <@${discordId}> (**${bietDanh}**) vừa dời hạn thêm **${soNgay} ngày**:\n${rD.join('\n')}`);
        return { success: true, message: `✅ Đã dời thành công thêm ${soNgay} ngày:\n${rD.join('\n')}` };
    } catch (err) {
        return { success: false, message: '❌ Lỗi dời Deadline: ' + err.message };
    }
});

// --- TAB 7 & TAB 9: VÍ, BXH, QUẢN TRỊ ---
ipcMain.handle('doidl_tong', async (event, arg) => {
    try {
        const soNgay = parseInt(typeof arg === 'object' ? arg.songay : arg) || 0;
        if (soNgay === 0) return { success: false, message: '❌ Số ngày dời phải khác 0!' };
        const resWork = await sheets.spreadsheets.values.get({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            range: 'Bang_Lam_Viec!A1:Z5000'
        });
        const rows = resWork.data.values || [];
        let vnToday = layNgayVN(), dU = [], countUpdate = 0;

        for (let i = 1; i < rows.length; i++) {
            let r = rows[i] || [];
            ROLES.forEach(role => {
                let dlStr = getCell(r, COL[`DL_${role}`]);
                let doneStr = getCell(r, COL[`DONE_${role}`]);
                let isDone = doneStr && (doneStr.toLowerCase() === 'true' || doneStr.toLowerCase() === 'x');
                let assignee = getCell(r, COL[role]);
                if (assignee && dlStr && !isDone) {
                    let dlDate = parseDL(dlStr, vnToday);
                    if (dlDate) {
                        dlDate.setTime(dlDate.getTime() + soNgay * 24 * 3600 * 1000);
                        dU.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL[`DL_${role}`])}${i + 1}`, values: [[formatDL(dlDate)]] });
                        countUpdate++;
                    }
                }
            });
        }

        if (dU.length > 0) {
            await sheets.spreadsheets.values.batchUpdate({
                spreadsheetId: CONFIG.SPREADSHEET_ID,
                requestBody: { valueInputOption: 'USER_ENTERED', data: dU }
            });
            return { success: true, message: `✅ **THÀNH CÔNG:** Đã dời đồng loạt **${countUpdate}** deadline thêm **${soNgay} ngày**!` };
        }
        return { success: true, message: `🤷 Hiện tại không có công việc nào đang chạy!` };
    } catch (err) {
        return { success: false, message: '❌ Lỗi dời DL tổng: ' + err.message };
    }
});

ipcMain.handle('checkhan', async () => {
    try {
        const resWork = await sheets.spreadsheets.values.get({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            range: 'Bang_Lam_Viec!A1:Z5000'
        });
        const rows = resWork.data.values || [];
        let vnToday = layNgayVN(), treDL = [], denHan = [], runningTruyen = "";

        for (let i = 1; i < rows.length; i++) {
            let r = rows[i] || [];
            if (getCell(r, 0) !== "") runningTruyen = getCell(r, 0);
            else if (!getCell(r, 1) && !getCell(r, 3) && !getCell(r, 8) && !getCell(r, 13)) runningTruyen = "";
            if (!runningTruyen) continue;
            let chap = layChapChuan(rows, i);

            ROLES.forEach(role => {
                let uN = getCell(r, COL[role]);
                let dlStr = getCell(r, COL[`DL_${role}`]);
                let d = getCell(r, COL[`DONE_${role}`]);
                if (uN && dlStr && !(d && (d.toLowerCase() === 'true' || d.toLowerCase() === 'x'))) {
                    let dlDate = parseDL(dlStr, vnToday);
                    if (dlDate) {
                        if (dlDate < vnToday) treDL.push(`- **${uN}**: ${runningTruyen} - C.${chap} (${role} - Hạn ${dlStr})`);
                        else if (
                            dlDate.getUTCFullYear() === vnToday.getUTCFullYear() &&
                            dlDate.getUTCMonth() === vnToday.getUTCMonth() &&
                            dlDate.getUTCDate() === vnToday.getUTCDate()
                        ) {
                            denHan.push(`- **${uN}**: ${runningTruyen} - C.${chap} (${role})`);
                        }
                    }
                }
            });
        }

        if (treDL.length === 0 && denHan.length === 0) return { success: true, message: "🎉 Không ai trễ hạn hoặc đến hạn hôm nay!" };
        let msg = `⏰ **TỔNG KẾT DEADLINE TOÀN TEAM (${layChuoiNgay(vnToday)})**\n\n`;
        if (treDL.length > 0) msg += `🚨 **DANH SÁCH TRỄ HẠN (${treDL.length}):**\n${treDL.join('\n')}\n\n`;
        if (denHan.length > 0) msg += `⚠️ **ĐẾN HẠN HÔM NAY (${denHan.length}):**\n${denHan.join('\n')}`;
        return { success: true, message: msg };
    } catch (err) {
        return { success: false, message: '❌ Lỗi kiểm tra hạn: ' + err.message };
    }
});

// DỌN DẸP CẢ "DONE QC" VÀ "TYPED" — TUYỆT ĐỐI KHÔNG GHI ĐÈ CỘT C (GIỮ NGUYÊN ARRAYFORMULA Ở C1)
ipcMain.handle('dondep', async () => {
    try {
        const resWork = await sheets.spreadsheets.values.get({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            range: 'Bang_Lam_Viec!A1:Z5000'
        });
        const rows = resWork.data.values || [];
        let blocks = [], start = -1;

        for (let i = 1; i < rows.length; i++) {
            let vA = getCell(rows[i] || [], 0);
            let vB = getCell(rows[i] || [], 1);
            let isE = (vA === "" && vB === "" && getCell(rows[i] || [], 3) === "" && getCell(rows[i] || [], 8) === "" && getCell(rows[i] || [], 13) === "");
            if (vA !== "") {
                if (start !== -1) blocks.push({ s: start, e: i - 1 });
                start = i;
            } else if (isE) {
                if (start !== -1) { blocks.push({ s: start, e: i - 1 }); start = -1; }
            } else {
                if (start === -1) start = i;
            }
        }
        if (start !== -1) blocks.push({ s: start, e: rows.length - 1 });

        let dataToUpdateJob = [], totalDoneQC = 0, totalTyped = 0;

        for (let b of blocks) {
            let kept = [], delCount = 0;
            for (let r = b.s; r <= b.e; r++) {
                let row = rows[r] || [];
                const statusC = getCell(row, 2).trim().toLowerCase();
                const doneQC = getCell(row, COL.DONE_QC).toLowerCase() === 'true';
                const hasType = getCell(row, COL.TYPE) !== '';
                const doneType = getCell(row, COL.DONE_TYPE).toLowerCase() === 'true';

                if (statusC === 'done qc' || doneQC) {
                    delCount++;
                    totalDoneQC++;
                } else if (statusC === 'typed' || (hasType && doneType)) {
                    delCount++;
                    totalTyped++;
                } else {
                    kept.push(row);
                }
            }

            if (delCount > 0) {
                let colBValues = [];
                let colDtoZValues = [];

                for (let i = 0; i < (b.e - b.s + 1); i++) {
                    if (i < kept.length) {
                        colBValues.push([kept[i][1] !== undefined ? kept[i][1] : ""]);
                        let rd = [];
                        for (let c = 3; c <= 25; c++) {
                            rd.push(kept[i][c] !== undefined ? kept[i][c] : "");
                        }
                        colDtoZValues.push(rd);
                    } else {
                        colBValues.push([""]);
                        colDtoZValues.push(Array(23).fill(""));
                    }
                }

                // Tách riêng B và D:Z — tuyệt đối KHÔNG ghi vào cột C để tránh lỗi #REF! công thức ARRAYFORMULA
                dataToUpdateJob.push(
                    { range: `Bang_Lam_Viec!B${b.s + 1}:B${b.e + 1}`, values: colBValues },
                    { range: `Bang_Lam_Viec!D${b.s + 1}:Z${b.e + 1}`, values: colDtoZValues }
                );
            }
        }

        const total = totalDoneQC + totalTyped;
        if (dataToUpdateJob.length > 0) {
            await sheets.spreadsheets.values.batchUpdate({
                spreadsheetId: CONFIG.SPREADSHEET_ID,
                requestBody: { valueInputOption: 'USER_ENTERED', data: dataToUpdateJob }
            });
            return {
                success: true,
                message: `✅ **DỌN DẸP HOÀN TẤT!**\n🧹 Đã xóa và đẩy lên tổng cộng **${total} chap** (**${totalDoneQC}** Done QC + **${totalTyped}** Typed).`
            };
        }
        return { success: true, message: `🤷 Không tìm thấy chap nào mang trạng thái "Done QC" hoặc "Typed" để dọn dẹp!` };
    } catch (err) {
        return { success: false, message: '❌ Lỗi dọn dẹp: ' + err.message };
    }
});

ipcMain.handle('dongbo', async () => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const resWork = await sheets.spreadsheets.values.get({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            range: 'Bang_Lam_Viec!A1:Z5000'
        });
        const rows = resWork.data.values || [];
        let dataToUpdate = [], updatedRowsCount = 0, runningTruyen = "";

        for (let i = 1; i < rows.length; i++) {
            let r = rows[i] || [];
            if (getCell(r, 0) !== "") runningTruyen = getCell(r, 0);
            else if (!getCell(r, 3) && !getCell(r, 8) && !getCell(r, 13)) runningTruyen = "";
            if (!runningTruyen) continue;
            const thongTin = thongTinMap[xoaRac(runningTruyen)];
            if (!thongTin || !getCell(r, COL.CHAP)) continue;

            let rowUpdated = false;
            let transName = getCell(r, COL.TRANS);
            if (transName && getCell(r, COL.LUONG_TRANS) === "" && thongTin.luongTrans > 0) {
                dataToUpdate.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL.LUONG_TRANS)}${i + 1}`, values: [[thongTin.luongTrans]] });
                rowUpdated = true;
            }
            let cleanName = getCell(r, COL.CLEAN);
            if (cleanName && getCell(r, COL.LUONG_CLEAN) === "" && thongTin.luongClean > 0) {
                dataToUpdate.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL.LUONG_CLEAN)}${i + 1}`, values: [[thongTin.luongClean]] });
                rowUpdated = true;
            } else if (!cleanName && transName && thongTin.cleanChinh) {
                dataToUpdate.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL.CLEAN)}${i + 1}`, values: [[thongTin.cleanChinh]] });
                if (thongTin.luongClean > 0) dataToUpdate.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL.LUONG_CLEAN)}${i + 1}`, values: [[thongTin.luongClean]] });
                rowUpdated = true;
            }
            let typeName = getCell(r, COL.TYPE);
            if (typeName && getCell(r, COL.LUONG_TYPE) === "" && thongTin.luongType > 0) {
                dataToUpdate.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL.LUONG_TYPE)}${i + 1}`, values: [[thongTin.luongType]] });
                rowUpdated = true;
            } else if (!typeName && transName && thongTin.typeChinh) {
                dataToUpdate.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL.TYPE)}${i + 1}`, values: [[thongTin.typeChinh]] });
                if (thongTin.luongType > 0) dataToUpdate.push({ range: `Bang_Lam_Viec!${colIndexToLetter(COL.LUONG_TYPE)}${i + 1}`, values: [[thongTin.luongType]] });
                rowUpdated = true;
            }
            if (rowUpdated) updatedRowsCount++;
        }

        if (dataToUpdate.length > 0) {
            await sheets.spreadsheets.values.batchUpdate({
                spreadsheetId: CONFIG.SPREADSHEET_ID,
                requestBody: { valueInputOption: 'USER_ENTERED', data: dataToUpdate }
            });
        }
        return { success: true, message: `✅ **ĐỒNG BỘ XONG!** Đã tự động điền bù Lương/Thầu chính cho **${updatedRowsCount}** dòng.` };
    } catch (err) {
        return { success: false, message: '❌ Lỗi đồng bộ: ' + err.message };
    }
});

ipcMain.handle('nganhang', async (event, arg) => {
    if (!isDataLoaded) await taiDuLieuHeThong();
    const rawId = typeof arg === 'string' ? arg : (arg && arg.discordId ? arg.discordId : '');
    const cleanId = String(rawId).replace(/['"\s]/g, '');
    const bietDanh = thanhVienMap[cleanId];
    let bData = bankDataMap[cleanId];
    if (!bietDanh || !bData) return { success: false, message: 'Lỗi: ID Discord chưa được đăng ký!' };
    let blData = bangLuongMap[bietDanh.toLowerCase()];
    return {
        success: true,
        message: `💳 **THẺ THÀNH VIÊN: ${bietDanh}**\n📈 Lương Bảng Lương: **${blData ? blData.luongCuoi : "0"}**\n💰 Lương tích lũy: **${bData.luong.toLocaleString()} đ**\n🪙 Xu: **${bData.xu}**\n⏰ Trễ DL: **${bData.treDL} lần** | 📅 Dời DL: **${bData.doiDL} lần**`
    };
});

ipcMain.handle('bangxephang', async () => {
    if (!isDataLoaded) await taiDuLieuHeThong();
    let sortedList = [...bangLuongList].sort((a, b) => b.soChap - a.soChap).slice(0, 10);
    let msg = `🏆 **BẢNG XẾP HẠNG TOP 10** 🏆\n\n`;
    sortedList.forEach((item, index) => {
        msg += `**#${index + 1}** ${item.tenHienThi} — **${item.soChap} job** (Lương: ${item.luongCuoi})\n`;
    });
    return { success: true, message: msg };
});

// ============================================================================
// 7. HỆ THỐNG TẢI TÀI LIỆU CHỐNG LEAK + ĐÓNG MÃ MỜ CHIA LÀN + LOG ẨN
// ============================================================================
const ROLE_WM_CONFIG = {
    TRANS: { band: 0, suffix: 'R', label: 'Trans' },
    CLEAN: { band: 1, suffix: 'C', label: 'Clean' },
    TYPE:  { band: 2, suffix: 'T', label: 'Type' },
    QC:    { band: 3, suffix: 'Q', label: 'QC' },
    FIX:   { band: 4, suffix: 'F', label: 'Fix' }
};

async function getWatermarkWindow() {
    if (watermarkWin && !watermarkWin.isDestroyed()) return watermarkWin;
    watermarkWin = new BrowserWindow({
        show: false,
        width: 800,
        height: 600,
        webPreferences: { nodeIntegration: false, contextIsolation: false }
    });

    const html = `<!DOCTYPE html><html><body><script>
        window.stampWatermark = (base64, mime, code, opacity, roleBand, rowNum) => new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                if (img.width > 12000 || img.height > 32000 || (img.width * img.height) > 150000000) {
                    return resolve(base64);
                }
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);

                const fontSize = Math.max(16, Math.min(26, Math.round(img.width / 42)));
                ctx.font = 'bold ' + fontSize + 'px Arial, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';

                const stepX = Math.max(280, Math.round(img.width / 3));
                const stepY = 440;

                const band = Number(roleBand) || 0;
                const rNum = Number(rowNum) || 1;
                const bandBaseY = 60 + (band % 5) * 85;
                const jitterY = ((rNum * 17) % 24) - 12;
                const startY = Math.max(30, bandBaseY + jitterY);
                const offsetX = 55 + ((rNum * 73 + band * 41) % Math.max(60, stepX - 110));

                for (let y = startY; y < img.height; y += stepY) {
                    for (let x = offsetX; x < img.width; x += stepX) {
                        ctx.save();
                        ctx.translate(x, y);
                        ctx.rotate(-0.26);
                        ctx.globalAlpha = opacity;
                        ctx.fillStyle = '#000000';
                        ctx.fillText(code, 0, 0);
                        ctx.fillStyle = '#ffffff';
                        ctx.fillText(code, 1.5, 1.5);
                        ctx.restore();
                    }
                }

                const outMime = (mime === 'image/png' || mime === 'image/webp') ? mime : 'image/jpeg';
                try {
                    const outUrl = (outMime === 'image/png')
                        ? canvas.toDataURL('image/png')
                        : canvas.toDataURL(outMime, 0.98);
                    if (outUrl && outUrl.startsWith('data:image/') && outUrl.length > 200) {
                        resolve(outUrl.split(',')[1]);
                    } else {
                        resolve(base64);
                    }
                } catch (e) {
                    resolve(base64);
                }
            };
            img.onerror = () => resolve(base64);
            img.src = 'data:' + mime + ';base64,' + base64;
        });
    </script></body></html>`;

    await watermarkWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
    return watermarkWin;
}

function detectImageMime(fileName) {
    const ext = path.extname(fileName || '').toLowerCase();
    if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
    if (ext === '.png') return 'image/png';
    if (ext === '.webp') return 'image/webp';
    return null;
}

async function watermarkImageBuffer(buffer, fileName, wmCode, roleBand = 0, rowNum = 1) {
    const mime = detectImageMime(fileName);
    if (!mime) return buffer;
    try {
        const win = await getWatermarkWindow();
        const b64In = buffer.toString('base64');
        const b64Out = await win.webContents.executeJavaScript(
            `window.stampWatermark(${JSON.stringify(b64In)}, ${JSON.stringify(mime)}, ${JSON.stringify(wmCode)}, ${WATERMARK_OPACITY}, ${Number(roleBand) || 0}, ${Number(rowNum) || 1})`
        );
        return Buffer.from(b64Out, 'base64');
    } catch (e) {
        return buffer;
    }
}

async function findChildFolderInsensitive(driveClient, parentId, candidateNames) {
    let folders = [], pt = null;
    do {
        const res = await driveClient.files.list({
            q: `'${parentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
            fields: 'nextPageToken, files(id, name)',
            pageSize: 1000,
            pageToken: pt
        });
        folders = folders.concat(res.data.files || []);
        pt = res.data.nextPageToken;
    } while (pt);

    for (const target of candidateNames) {
        const tLower = String(target).trim().toLowerCase();
        const hit = folders.find(f => f.name.trim().toLowerCase() === tLower);
        if (hit) return hit;
    }
    return null;
}

async function listNonFolderFiles(driveClient, folderId) {
    let files = [], pt = null;
    do {
        const res = await driveClient.files.list({
            q: `'${folderId}' in parents and trashed = false and not mimeType contains 'application/vnd.google-apps.'`,
            fields: 'nextPageToken, files(id, name, mimeType)',
            orderBy: 'name',
            pageSize: 1000,
            pageToken: pt
        });
        files = files.concat(res.data.files || []);
        pt = res.data.nextPageToken;
    } while (pt);
    return files;
}

async function executeDownloadJobs(uploadDrive, downloadJobs, wmCode, roleBand, rowNum, progressSource) {
    const savedCount = {};
    for (let i = 0; i < downloadJobs.length; i++) {
        const job = downloadJobs[i];
        fs.mkdirSync(job.destDir, { recursive: true });
        if (!savedCount[job.label]) savedCount[job.label] = 0;

        if (mainWindow) {
            mainWindow.webContents.send('download-progress', {
                source: progressSource,
                current: i + 1,
                total: downloadJobs.length,
                fileName: `[${job.label}] ${job.file.name}`
            });
        }

        const resp = await uploadDrive.files.get(
            { fileId: job.file.id, alt: 'media' },
            { responseType: 'arraybuffer' }
        );
        const rawBuffer = Buffer.from(resp.data);
        const ext = path.extname(job.file.name).toLowerCase();

        if (ext === '.zip' && AdmZip) {
            try {
                const zip = new AdmZip(rawBuffer);
                for (const entry of zip.getEntries()) {
                    if (entry.isDirectory) continue;
                    const entryName = path.basename(entry.entryName);
                    if (!entryName || entryName.startsWith('.') || entry.entryName.includes('__MACOSX')) continue;

                    const finalBuf = await watermarkImageBuffer(entry.getData(), entryName, wmCode, roleBand, rowNum);
                    fs.writeFileSync(path.join(job.destDir, entryName), finalBuf);
                    savedCount[job.label]++;
                }
            } catch (zipErr) {
                fs.writeFileSync(path.join(job.destDir, job.file.name), rawBuffer);
                savedCount[job.label]++;
            }
        } else {
            const finalBuf = await watermarkImageBuffer(rawBuffer, job.file.name, wmCode, roleBand, rowNum);
            fs.writeFileSync(path.join(job.destDir, job.file.name), finalBuf);
            savedCount[job.label]++;
        }
    }
    return savedCount;
}

// --- TẢI TÀI LIỆU CHAP CHO TRANS / CLEAN / TYPE (TAB 5) ---
ipcMain.handle('download-chapter', async (event, payload) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const discordId = String(payload.discordId || '').replace(/['"\s]/g, '');
        const bietDanh = thanhVienMap[discordId];
        const bData = bankDataMap[discordId];
        if (!bietDanh || !bData) {
            return { success: false, message: '❌ ID Discord chưa được đăng ký trong hệ thống!' };
        }

        const truyenRaw = String(payload.truyenRaw || '').trim();
        const chap = String(payload.chap || '').trim();
        const role = String(payload.role || '').toUpperCase();

        const resWork = await sheets.spreadsheets.values.get({
            spreadsheetId: CONFIG.SPREADSHEET_ID,
            range: 'Bang_Lam_Viec!A1:Z5000'
        });
        const rowMap = buildRowMap(resWork.data.values || []);
        const taskKey = `${xoaRac(truyenRaw).substring(0, 50)}_${chap.toLowerCase()}_${role.toLowerCase()}`;
        const taskRow = rowMap[taskKey];

        if (!taskRow) {
            return { success: false, message: '❌ Không tìm thấy deadline hợp lệ trên bảng!' };
        }
        const workers = getCell(taskRow.r, COL[role]).toLowerCase().split(',').map(s => s.trim());
        const doneVal = getCell(taskRow.r, COL[`DONE_${role}`]).toLowerCase();
        if (!workers.includes(bietDanh.toLowerCase()) || doneVal === 'true' || doneVal === 'x') {
            return { success: false, message: '🔒 Bạn không còn quyền tải chap này (đã báo Done hoặc không thuộc deadline của bạn).' };
        }

        const info = thongTinMap[xoaRac(truyenRaw)];
        const parentFolderId = extractDriveId(info ? info.linkDrive : '');
        if (!parentFolderId) {
            return { success: false, message: '❌ Bộ truyện này chưa có Link Drive hợp lệ trên bảng Thông Tin Truyện.' };
        }

        const pick = await dialog.showOpenDialog(mainWindow, {
            title: `Chọn thư mục lưu ${truyenRaw} - Chap ${chap}`,
            properties: ['openDirectory', 'createDirectory']
        });
        if (pick.canceled || !pick.filePaths || pick.filePaths.length === 0) {
            return { success: false, message: '⚠️ Đã hủy thao tác tải xuống.' };
        }

        const { uploadDrive } = getUploadDrive();
        const chapFolder = await findChildFolderInsensitive(uploadDrive, parentFolderId, [
            chap, `chap ${chap}`, `c${chap}`, `chapter ${chap}`
        ]);
        if (!chapFolder) {
            return { success: false, message: `❌ Không tìm thấy thư mục Chap "${chap}" trên Drive của bộ ${info.tenGoc}.` };
        }

        const safeTruyen = info.tenGoc.replace(/[<>:"/\\|?*]/g, '_').trim();
        const safeChap = chap.replace(/[<>:"/\\|?*]/g, '_').trim();
        const rootDestDir = path.join(
            pick.filePaths[0],
            role === 'TYPE' ? `${safeTruyen}_Chap_${safeChap}_TYPE` : `${safeTruyen}_Chap_${safeChap}_RAW`
        );

        const rawSubFolder = await findChildFolderInsensitive(uploadDrive, chapFolder.id, ['RAW']);
        const rawFiles = await listNonFolderFiles(uploadDrive, rawSubFolder ? rawSubFolder.id : chapFolder.id);

        let downloadJobs = [];
        let missingNotes = [];

        if (role === 'TYPE') {
            if (rawFiles.length > 0) {
                const rawDest = path.join(rootDestDir, 'RAW');
                rawFiles.forEach(f => downloadJobs.push({ label: 'RAW', file: f, destDir: rawDest }));
            } else {
                missingNotes.push('⚠️ Chưa thấy file RAW trên Drive.');
            }

            const cleanSubFolder = await findChildFolderInsensitive(uploadDrive, chapFolder.id, ['CLEAN', 'EDIT']);
            if (cleanSubFolder) {
                const cleanFiles = await listNonFolderFiles(uploadDrive, cleanSubFolder.id);
                if (cleanFiles.length > 0) {
                    const cleanDest = path.join(rootDestDir, 'CLEAN');
                    cleanFiles.forEach(f => downloadJobs.push({ label: 'CLEAN', file: f, destDir: cleanDest }));
                } else {
                    missingNotes.push('⚠️ Thư mục CLEAN trên Drive hiện đang trống.');
                }
            } else {
                missingNotes.push('⚠️ Chưa có thư mục CLEAN trên Drive (Clean chưa nộp bài).');
            }
        } else {
            if (rawFiles.length > 0) {
                rawFiles.forEach(f => downloadJobs.push({ label: 'RAW', file: f, destDir: rootDestDir }));
            }
        }

        if (downloadJobs.length === 0) {
            return {
                success: false,
                message: `❌ Không tìm thấy file nào để tải cho **${info.tenGoc} - Chap ${chap}**!\n${missingNotes.join('\n')}`
            };
        }

        const wmCfg = ROLE_WM_CONFIG[role] || ROLE_WM_CONFIG.TRANS;
        const wmCode = `M${bData.row}${wmCfg.suffix}`;
        const savedCount = await executeDownloadJobs(uploadDrive, downloadJobs, wmCode, wmCfg.band, bData.row, 'dl');

        const countSummary = Object.entries(savedCount).map(([k, v]) => `${k}: ${v} file`).join(' | ');
        await ghiNhatKyTaiAn(
            `📥 **[LOG TẢI DEADLINE]** — \`${layGioNgayVN()}\`\n` +
            `👤 **${bietDanh}** (\`${discordId}\` | Mã mờ: \`${wmCode}\` | Vị trí: **${role}**)\n` +
            `📚 **${info.tenGoc}** — Chap **${chap}**\n` +
            `📦 Đã tải: ${countSummary}`
        );

        shell.openPath(rootDestDir).catch(() => {});

        let summary = role === 'TYPE'
            ? `✅ Tải xong cho **TYPE (${info.tenGoc} - Chap ${chap})**:\n- 📂 RAW: **${savedCount.RAW || 0} file**\n- 📂 CLEAN: **${savedCount.CLEAN || 0} file**`
            : `✅ Tải xong **${savedCount.RAW || 0} file RAW** của **${info.tenGoc} - Chap ${chap}**!`;

        if (missingNotes.length > 0) summary += `\n\n${missingNotes.join('\n')}`;
        summary += `\n📁 Thư mục lưu: ${rootDestDir}`;

        return { success: true, message: summary };
    } catch (err) {
        return { success: false, message: '❌ Lỗi tải tài liệu chap: ' + err.message };
    }
});

// --- TẢI TÀI LIỆU CHAP CHO FIX (TAB 1) ---
ipcMain.handle('download-chapter-qc', async (event, payload) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const discordId = String(payload.discordId || '').replace(/['"\s]/g, '');
        const bietDanh = thanhVienMap[discordId];
        const bData = bankDataMap[discordId];
        if (!bietDanh || !bData) {
            return { success: false, message: '❌ ID Discord chưa được đăng ký trong hệ thống!' };
        }

        const truyenInput = String(payload.truyen || '').trim();
        const chap = String(payload.chap || '').trim();
        const role = String(payload.role || 'FIX').toUpperCase();

        if (!truyenInput || !chap) {
            return { success: false, message: '⚠️ Vui lòng nhập đầy đủ Tên Truyện và Số Chap trước khi tải!' };
        }

        const info = thongTinMap[xoaRac(truyenInput)];
        if (!info) {
            return { success: false, message: `❌ Không tìm thấy bộ truyện "${truyenInput}" trong bảng Thông Tin Truyện!` };
        }

        const isPrivilege = (discordId === QC_MANAGER_DISCORD_ID) || /(qc|boss|admin|lead|quản|ql|chủ|owner)/i.test(bData.role || '');

        if (!isPrivilege) {
            const resWork = await sheets.spreadsheets.values.get({
                spreadsheetId: CONFIG.SPREADSHEET_ID,
                range: 'Bang_Lam_Viec!A1:Z5000'
            });
            const rowMap = buildRowMap(resWork.data.values || []);
            const baseKey = `${xoaRac(info.tenGoc).substring(0, 50)}_${chap.toLowerCase()}`;
            let isAssignedToChap = false;
            for (const rName of ROLES) {
                const entry = rowMap[`${baseKey}_${rName.toLowerCase()}`];
                if (entry) {
                    const workers = getCell(entry.r, COL[rName]).toLowerCase().split(',').map(s => s.trim());
                    if (workers.includes(bietDanh.toLowerCase())) {
                        isAssignedToChap = true;
                        break;
                    }
                }
            }
            if (!isAssignedToChap) {
                await ghiNhatKyTaiAn(
                    `🚨 **[CẢNH BÁO TẢI TRÁI PHÉP - FIX]** — \`${layGioNgayVN()}\`\n` +
                    `👤 **${bietDanh}** (\`${discordId}\` | Role: ${bData.role || 'Trống'})\n` +
                    `📚 Định tải file Fix: **${info.tenGoc}** — Chap **${chap}** (Không thuộc nhân sự chap, đã bị chặn)`
                );
                return {
                    success: false,
                    message: `🔒 Bạn không nằm trong danh sách nhân sự làm **${info.tenGoc} - Chap ${chap}** nên không có quyền tải file Fix!`
                };
            }
        }

        const parentFolderId = extractDriveId(info.linkDrive);
        if (!parentFolderId) {
            return { success: false, message: '❌ Bộ truyện này chưa có Link Drive hợp lệ trên bảng Thông Tin Truyện.' };
        }

        const pick = await dialog.showOpenDialog(mainWindow, {
            title: `Chọn thư mục lưu ${info.tenGoc} - Chap ${chap} (${role})`,
            properties: ['openDirectory', 'createDirectory']
        });
        if (pick.canceled || !pick.filePaths || pick.filePaths.length === 0) {
            return { success: false, message: '⚠️ Đã hủy thao tác tải xuống.' };
        }

        const { uploadDrive } = getUploadDrive();
        const chapFolder = await findChildFolderInsensitive(uploadDrive, parentFolderId, [
            chap, `chap ${chap}`, `c${chap}`, `chapter ${chap}`
        ]);
        if (!chapFolder) {
            return { success: false, message: `❌ Không tìm thấy thư mục Chap "${chap}" trên Drive của bộ ${info.tenGoc}.` };
        }

        const safeTruyen = info.tenGoc.replace(/[<>:"/\\|?*]/g, '_').trim();
        const safeChap = chap.replace(/[<>:"/\\|?*]/g, '_').trim();
        const rootDestDir = path.join(pick.filePaths[0], `${safeTruyen}_Chap_${safeChap}_${role}`);

        let downloadJobs = [];
        let missingNotes = [];
        const addedFolderIds = new Set();

        const queueSubFolder = async (label, candidateNames) => {
            const sub = await findChildFolderInsensitive(uploadDrive, chapFolder.id, candidateNames);
            if (!sub || addedFolderIds.has(sub.id)) return false;
            addedFolderIds.add(sub.id);
            const files = await listNonFolderFiles(uploadDrive, sub.id);
            if (files.length === 0) return false;
            const dest = path.join(rootDestDir, label);
            files.forEach(f => downloadJobs.push({ label, file: f, destDir: dest }));
            return true;
        };

        const hasQC = await queueSubFolder('QC', ['QC']);
        const hasProduct = (await queueSubFolder('TYPE', ['TYPE'])) || (await queueSubFolder('EDIT', ['EDIT']));
        if (!hasQC) missingNotes.push('⚠️ Chưa có file trong thư mục QC.');
        if (!hasProduct) missingNotes.push('⚠️ Chưa có file trong thư mục TYPE / EDIT.');

        if (downloadJobs.length === 0) {
            return {
                success: false,
                message: `❌ Không tìm thấy file nào để tải cho **${info.tenGoc} - Chap ${chap}**!\n${missingNotes.join('\n')}`
            };
        }

        const wmCfg = ROLE_WM_CONFIG.FIX;
        const wmCode = `M${bData.row}${wmCfg.suffix}`;
        const savedCount = await executeDownloadJobs(uploadDrive, downloadJobs, wmCode, wmCfg.band, bData.row, 'fix');

        const countSummary = Object.entries(savedCount).map(([k, v]) => `${k}: ${v} file`).join(' | ');
        await ghiNhatKyTaiAn(
            `🔧 **[LOG TẢI FIX]** — \`${layGioNgayVN()}\`\n` +
            `👤 **${bietDanh}** (\`${discordId}\` | Mã mờ: \`${wmCode}\`)\n` +
            `📚 **${info.tenGoc}** — Chap **${chap}**\n` +
            `📦 Đã tải: ${countSummary}`
        );

        shell.openPath(rootDestDir).catch(() => {});

        const detailLines = Object.entries(savedCount).map(([k, v]) => `- 📂 ${k}: **${v} file**`);
        let summary = `✅ Tải xong file **FIX (${info.tenGoc} - Chap ${chap})**:\n${detailLines.join('\n')}`;
        if (missingNotes.length > 0) summary += `\n\n${missingNotes.join('\n')}`;
        summary += `\n📁 Thư mục lưu: ${rootDestDir}`;

        return { success: true, message: summary };
    } catch (err) {
        return { success: false, message: '❌ Lỗi tải hàng Fix: ' + err.message };
    }
});

// ============================================================================
// 8. TAB 8 RIÊNG CHO QC: QUẢN LÝ GIAO DL (MÃ 2525) + XEM DL BẢNG PHỤ + TẢI CHỌN LỌC + TRIỆU HỒI QL
// ============================================================================
async function loadSheet2BothTabs() {
    const resMeta = await sheets.spreadsheets.get({
        spreadsheetId: SPREADSHEET_ID_2,
        fields: 'sheets(properties(sheetId,title),merges)'
    });
    const tabs = ['MANHWA', 'MANGA'];
    const result = {};

    for (const tabName of tabs) {
        const meta = (resMeta.data.sheets || []).find(s => s.properties.title === tabName);
        if (!meta) continue;
        const resVals = await sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID_2,
            range: `${tabName}!A1:P5000`
        });
        const rows = resVals.data.values || [];
        const qcColIdx = detectSheet2QCCol(rows);
        const seriesNames = buildSeriesNameArray(rows, meta.merges || [], COL_S2.TRUYEN, COL_S2.CHAP);
        result[tabName] = {
            sheetId: meta.properties.sheetId,
            merges: meta.merges || [],
            rows,
            qcColIdx,
            seriesNames
        };
    }
    return result;
}

// 8.1. Lấy danh sách thành viên QC từ Thanh_Vien (Cột D chứa "QC")
ipcMain.handle('get-qc-members', async () => {
    try {
        await taiDuLieuHeThong();
        const members = [];
        for (const [dId, info] of Object.entries(bankDataMap)) {
            if (/\bqc\b/i.test(info.role || '') || String(info.role || '').toLowerCase().includes('qc')) {
                members.push({
                    discordId: dId,
                    bietDanh: thanhVienMap[dId] || '',
                    role: info.role || 'QC',
                    row: info.row
                });
            }
        }
        members.sort((a, b) => a.row - b.row);
        return { success: true, members };
    } catch (err) {
        return { success: false, message: '❌ Lỗi tải danh sách thành viên QC: ' + err.message };
    }
});

// 8.2. Quét các chap chưa QC trên Bang_Lam_Viec (Cột C = "Typed" & Cột S chưa tick)
ipcMain.handle('get-unqc-chapters', async () => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();

        const [resWork, resSheet, sheet2Data] = await Promise.all([
            sheets.spreadsheets.values.get({ spreadsheetId: CONFIG.SPREADSHEET_ID, range: 'Bang_Lam_Viec!A1:S5000' }),
            sheets.spreadsheets.get({ spreadsheetId: CONFIG.SPREADSHEET_ID, fields: 'sheets(properties(sheetId,title),merges)' }),
            loadSheet2BothTabs()
        ]);

        const assignedMap = {};
        for (const tabData of Object.values(sheet2Data)) {
            for (let i = 2; i < tabData.rows.length; i++) {
                const r = tabData.rows[i] || [];
                const tr = tabData.seriesNames[i];
                const ch = getCell(r, COL_S2.CHAP);
                const qcName = getCell(r, tabData.qcColIdx);
                const linkSP = getCell(r, COL_S2.LINK_SP);
                if (tr && ch && qcName && !linkSP) {
                    assignedMap[`${xoaRac(tr)}___${ch.toLowerCase()}`] = {
                        qcName,
                        dlStr: getCell(r, COL_S2.DEADLINE)
                    };
                }
            }
        }

        const rows = resWork.data.values || [];
        const mainMeta = (resSheet.data.sheets || []).find(s => s.properties.title === 'Bang_Lam_Viec');
        const seriesNames = buildSeriesNameArray(rows, mainMeta ? mainMeta.merges : [], COL.TRUYEN, COL.CHAP);

        const chapters = [];
        for (let i = 1; i < rows.length; i++) {
            const r = rows[i] || [];
            const truyenRaw = seriesNames[i];
            const chap = getCell(r, COL.CHAP);
            if (!truyenRaw || !chap) continue;

            const statusColC = getCell(r, COL.STATUS).toLowerCase();
            const doneQCColS = getCell(r, COL.DONE_QC).toLowerCase();
            const isQCChecked = (doneQCColS === 'true' || doneQCColS === 'x');

            if (statusColC === 'typed' && !isQCChecked) {
                const assigned = assignedMap[`${xoaRac(truyenRaw)}___${chap.toLowerCase()}`];
                chapters.push({
                    rowIndex: i + 1,
                    truyenRaw,
                    chap,
                    alreadyAssigned: Boolean(assigned),
                    status: assigned
                        ? `Typed (Đã giao: ${assigned.qcName} — Hạn ${assigned.dlStr || '--/--'})`
                        : 'Typed — Chưa giao QC'
                });
            }
        }

        chapters.sort((a, b) => Number(a.alreadyAssigned) - Number(b.alreadyAssigned));
        return { success: true, chapters };
    } catch (err) {
        return { success: false, message: '❌ Lỗi quét chap chưa QC: ' + err.message };
    }
});

// 8.3. Quản lý giao deadline QC (mã khóa 2525): điền tên QC + hạn (dd/mm) vào Bảng Phụ & báo Discord
ipcMain.handle('assign-qc-deadlines', async (event, payload) => {
    try {
        if (String((payload && payload.passcode) || '').trim() !== QC_MANAGER_PASSCODE) {
            return { success: false, message: '❌ Sai mã khóa Quản Lý QC!' };
        }
        if (!isDataLoaded) await taiDuLieuHeThong();

        const memberDiscordId = String(payload.memberDiscordId || '').replace(/['"\s]/g, '');
        const memberName = String(payload.memberName || thanhVienMap[memberDiscordId] || '').trim();
        const days = Math.max(1, parseInt(payload.days, 10) || 1);
        const chapters = Array.isArray(payload.chapters) ? payload.chapters : [];

        if (!memberName || chapters.length === 0) {
            return { success: false, message: '⚠️ Thiếu thông tin thành viên QC hoặc danh sách chap!' };
        }

        const dlDateObj = new Date(layNgayVN().getTime() + days * 86400000);
        const deadlineStr = formatDL(dlDateObj);

        let sheet2Data = await loadSheet2BothTabs();
        const headerEnsured = new Set();
        const assignedLines = [];
        const warningLines = [];

        for (const chItem of chapters) {
            const truyenRaw = String(chItem.truyenRaw || '').trim();
            const chapStr = String(chItem.chap || '').trim();
            if (!truyenRaw || !chapStr) continue;

            const normTr = xoaRac(truyenRaw);
            const info = thongTinMap[normTr];
            const preferredTab = (info && info.loai && info.loai.toLowerCase().includes('manga')) ? 'MANGA' : 'MANHWA';
            const tabOrder = preferredTab === 'MANGA' ? ['MANGA', 'MANHWA'] : ['MANHWA', 'MANGA'];

            let targetTab = null;
            let targetRowIndex = -1;

            for (const tabName of tabOrder) {
                const td = sheet2Data[tabName];
                if (!td) continue;
                for (let i = 2; i < td.rows.length; i++) {
                    if (td.seriesNames[i] && xoaRac(td.seriesNames[i]) === normTr && getCell(td.rows[i], COL_S2.CHAP).toLowerCase() === chapStr.toLowerCase()) {
                        targetTab = tabName;
                        targetRowIndex = i + 1;
                        break;
                    }
                }
                if (targetRowIndex !== -1) break;
            }

            if (targetRowIndex === -1) {
                targetTab = sheet2Data[preferredTab] ? preferredTab : Object.keys(sheet2Data)[0];
                const td = sheet2Data[targetTab];
                if (!td) {
                    warningLines.push(`- ${truyenRaw} (Chap ${chapStr}): không tìm thấy tab Bảng Phụ.`);
                    continue;
                }

                let emptySlotRowIdx = -1;
                let lastSeriesRowIdx = -1;
                let mergeStart = -1, mergeEnd = -1;
                const liveMergesB = td.merges.filter(m => m.startColumnIndex === 1 && m.endColumnIndex === 2);

                for (let i = 2; i < td.rows.length; i++) {
                    if (td.seriesNames[i] && xoaRac(td.seriesNames[i]) === normTr) {
                        const inMerge = liveMergesB.find(m => i >= m.startRowIndex && i < m.endRowIndex);
                        if (mergeStart === -1 && inMerge) {
                            mergeStart = inMerge.startRowIndex;
                            mergeEnd = inMerge.endRowIndex;
                        }
                        if (getCell(td.rows[i], COL_S2.CHAP) !== "") {
                            lastSeriesRowIdx = i;
                        } else if (emptySlotRowIdx === -1) {
                            emptySlotRowIdx = i;
                        }
                    }
                }

                if (emptySlotRowIdx !== -1) {
                    targetRowIndex = emptySlotRowIdx + 1;
                    await sheets.spreadsheets.values.update({
                        spreadsheetId: SPREADSHEET_ID_2,
                        range: `${targetTab}!E${targetRowIndex}`,
                        valueInputOption: 'USER_ENTERED',
                        requestBody: { values: [[chapStr]] }
                    });
                } else {
                    let realLast = 2;
                    for (let i = td.rows.length - 1; i >= 2; i--) {
                        if (getCell(td.rows[i], COL_S2.TRUYEN) !== "" || getCell(td.rows[i], COL_S2.CHAP) !== "") {
                            realLast = i;
                            break;
                        }
                    }
                    const isNewSeries = (lastSeriesRowIdx === -1 && mergeStart === -1);
                    const insertIdx = isNewSeries ? realLast + 1 : (lastSeriesRowIdx !== -1 ? lastSeriesRowIdx + 1 : mergeEnd);
                    const reqs = [];

                    if (!isNewSeries && mergeStart !== -1) {
                        reqs.push({ unmergeCells: { range: { sheetId: td.sheetId, startRowIndex: mergeStart, endRowIndex: mergeEnd, startColumnIndex: 1, endColumnIndex: 2 } } });
                    }
                    reqs.push({ insertDimension: { range: { sheetId: td.sheetId, dimension: 'ROWS', startIndex: insertIdx, endIndex: insertIdx + 1 }, inheritFromBefore: true } });
                    if (!isNewSeries && mergeStart !== -1) {
                        reqs.push({ mergeCells: { range: { sheetId: td.sheetId, startRowIndex: mergeStart, endRowIndex: mergeEnd + 1, startColumnIndex: 1, endColumnIndex: 2 }, mergeType: 'MERGE_COLUMNS' } });
                    }

                    await sheets.spreadsheets.batchUpdate({
                        spreadsheetId: SPREADSHEET_ID_2,
                        requestBody: { requests: reqs }
                    });

                    targetRowIndex = insertIdx + 1;
                    const initCells = [{ range: `${targetTab}!E${targetRowIndex}`, values: [[chapStr]] }];
                    if (isNewSeries) {
                        initCells.push({ range: `${targetTab}!B${targetRowIndex}`, values: [[info ? info.tenGoc : truyenRaw]] });
                    }
                    await sheets.spreadsheets.values.batchUpdate({
                        spreadsheetId: SPREADSHEET_ID_2,
                        requestBody: { valueInputOption: 'USER_ENTERED', data: initCells }
                    });

                    sheet2Data = await loadSheet2BothTabs();
                }
            }

            const tdFinal = sheet2Data[targetTab];
            const qcColLetter = colIndexToLetter(tdFinal.qcColIdx);
            const batchData = [
                { range: `${targetTab}!H${targetRowIndex}`, values: [[deadlineStr]] },
                { range: `${targetTab}!${qcColLetter}${targetRowIndex}`, values: [[memberName]] }
            ];

            if (!headerEnsured.has(targetTab)) {
                const h1 = getCell(tdFinal.rows[0] || [], tdFinal.qcColIdx);
                const h2 = getCell(tdFinal.rows[1] || [], tdFinal.qcColIdx);
                if (!h1 && !h2) {
                    batchData.push({ range: `${targetTab}!${qcColLetter}2`, values: [['NGƯỜI QC']] });
                }
                headerEnsured.add(targetTab);
            }

            await sheets.spreadsheets.values.batchUpdate({
                spreadsheetId: SPREADSHEET_ID_2,
                requestBody: { valueInputOption: 'USER_ENTERED', data: batchData }
            });

            assignedLines.push(`- **${info ? info.tenGoc : truyenRaw}** — Chap **${chapStr}** *(Bảng ${targetTab})*`);
        }

        if (assignedLines.length === 0) {
            return { success: false, message: '❌ Không giao được chap nào!\n' + warningLines.join('\n') };
        }

        const tagQC = memberDiscordId ? `<@${memberDiscordId}> (**${memberName}**)` : `**${memberName}**`;
        const notifyMsg =
            `📌 **GIAO DEADLINE QC MỚI** 📌\n` +
            `👤 **Người nhận:** ${tagQC}\n` +
            `⏰ **Hạn chót:** **${deadlineStr}** *(${days} ngày)*\n\n` +
            `📋 **Danh sách chap cần QC (${assignedLines.length} chap):**\n` +
            `${assignedLines.join('\n')}\n\n` +
            `📥 *Vào **Meowtime Tool → Tab 8 (Khu Vực QC)** để tải hàng và nộp sản phẩm nhé!*`;

        await guiThongBaoDiscord(CONFIG.CHANNEL_QC_GIAO_DL || CONFIG.CHANNEL_DONE_QC, notifyMsg);

        let reply = `✅ Đã giao **${assignedLines.length} chap** cho **${memberName}** (Hạn: **${deadlineStr}**), tự động cập nhật Bảng Phụ và báo lên nhóm Discord!`;
        if (warningLines.length > 0) reply += `\n\n⚠️ Lưu ý:\n${warningLines.join('\n')}`;
        return { success: true, message: reply };
    } catch (err) {
        return { success: false, message: '❌ Lỗi giao deadline QC: ' + err.message };
    }
});

// 8.4. QC xem danh sách deadline chưa làm trên BẢNG PHỤ (MANHWA & MANGA)
ipcMain.handle('get-qc-pending-tasks', async (event, discordIdRaw) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const cleanId = String(discordIdRaw || '').replace(/['"\s]/g, '');
        const bietDanh = thanhVienMap[cleanId];
        if (!bietDanh) {
            return { success: false, message: '❌ ID Discord chưa được đăng ký trong bảng Thanh_Vien!' };
        }

        const sheet2Data = await loadSheet2BothTabs();
        const vnToday = layNgayVN();
        const targetLower = bietDanh.toLowerCase().trim();
        const tasks = [];

        for (const [tabName, td] of Object.entries(sheet2Data)) {
            for (let i = 2; i < td.rows.length; i++) {
                const r = td.rows[i] || [];
                const truyenRaw = td.seriesNames[i];
                const chap = getCell(r, COL_S2.CHAP);
                if (!truyenRaw || !chap) continue;

                const qcWorkers = getCell(r, td.qcColIdx).toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
                if (!qcWorkers.includes(targetLower)) continue;

                const linkSP = getCell(r, COL_S2.LINK_SP);
                if (linkSP !== "") continue;

                const dlStr = getCell(r, COL_S2.DEADLINE);
                const dlDate = parseDL(dlStr.split(' ')[0], vnToday);
                const isOverdue = dlDate ? (vnToday.getTime() > dlDate.getTime()) : false;

                tasks.push({
                    sheetTab: tabName,
                    rowIndex: i + 1,
                    truyenRaw,
                    chap,
                    dlStr: dlStr || 'Chưa có',
                    isOverdue
                });
            }
        }

        return { success: true, bietDanh, tasks };
    } catch (err) {
        return { success: false, message: '❌ Lỗi quét deadline QC trên Bảng Phụ: ' + err.message };
    }
});

// 8.5. Triệu hồi Quản lý giao deadline QC (tag trực tiếp ID 1258290926661406771)
ipcMain.handle('summon-qc-manager', async (event, payload) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const cleanId = String((payload && payload.discordId) || '').replace(/['"\s]/g, '');
        const bietDanh = thanhVienMap[cleanId];
        if (!bietDanh) {
            return { success: false, message: '❌ ID Discord chưa được đăng ký trong bảng Thanh_Vien!' };
        }

        const qty = Math.max(1, parseInt(payload.quantity, 10) || 1);
        const managerId = String(payload.managerId || QC_MANAGER_DISCORD_ID).replace(/['"\s]/g, '');

        const msg =
            `📣 **TRIỆU HỒI QUẢN LÝ GIAO DEADLINE QC!** 📣\n` +
            `👑 <@${managerId}> ơi! Bạn <@${cleanId}> (**${bietDanh}**) đang sẵn sàng nhận **${qty} chap** để QC ạ!`;

        const ok = await guiThongBaoDiscord(CONFIG.CHANNEL_QC_GIAO_DL || CONFIG.CHANNEL_DONE_QC, msg);
        if (!ok) return { success: false, message: '❌ Không gửi được tin nhắn triệu hồi lên Discord!' };
        return { success: true, message: `✅ Đã triệu hồi Quản lý (<@${managerId}>) xin **${qty} chap** QC lên nhóm Discord!` };
    } catch (err) {
        return { success: false, message: '❌ Lỗi triệu hồi Quản lý: ' + err.message };
    }
});

async function verifyQCAuthorizedForChapter(discordId, bietDanh, bData, truyenName, chapStr) {
    const isBossOrManager = (discordId === QC_MANAGER_DISCORD_ID) || /(boss|admin|lead|quản|ql|chủ|owner)/i.test(bData.role || '');
    if (isBossOrManager) return { allowed: true, reason: 'ADMIN' };

    const isQCRole = /\bqc\b/i.test(bData.role || '') || String(bData.role || '').toLowerCase().includes('qc');
    if (!isQCRole) {
        return { allowed: false, reason: `Tài khoản **${bietDanh}** không mang role QC.` };
    }

    const sheet2Data = await loadSheet2BothTabs();
    const normTr = xoaRac(truyenName);
    const chapLow = String(chapStr || '').trim().toLowerCase();
    const targetLower = bietDanh.toLowerCase().trim();

    for (const td of Object.values(sheet2Data)) {
        for (let i = 2; i < td.rows.length; i++) {
            const r = td.rows[i] || [];
            if (td.seriesNames[i] && xoaRac(td.seriesNames[i]) === normTr && getCell(r, COL_S2.CHAP).toLowerCase() === chapLow) {
                const qcWorkers = getCell(r, td.qcColIdx).toLowerCase().split(',').map(s => s.trim());
                const linkSP = getCell(r, COL_S2.LINK_SP);
                if (qcWorkers.includes(targetLower) && linkSP === "") {
                    return { allowed: true, reason: 'ASSIGNED_QC' };
                }
            }
        }
    }

    return {
        allowed: false,
        reason: `Bạn không (hoặc không còn) được giao QC chap **${truyenName} - Chap ${chapStr}** trên Bảng Phụ!`
    };
}

// 8.6. Quét thư mục chap trên Drive trả về đúng tùy chọn hiện có (RAW / CLEAN / TYPE / EDIT)
ipcMain.handle('scan-qc-folder-options', async (event, payload) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const discordId = String((payload && payload.discordId) || '').replace(/['"\s]/g, '');
        const bietDanh = thanhVienMap[discordId];
        const bData = bankDataMap[discordId];
        if (!bietDanh || !bData) {
            return { success: false, message: '❌ ID Discord chưa được đăng ký trong hệ thống!' };
        }

        const truyen = String((payload && payload.truyen) || '').trim();
        const chap = String((payload && payload.chap) || '').trim();
        const info = thongTinMap[xoaRac(truyen)];
        if (!info) return { success: false, message: `❌ Không tìm thấy thông tin bộ truyện "${truyen}".` };

        const auth = await verifyQCAuthorizedForChapter(discordId, bietDanh, bData, info.tenGoc, chap);
        if (!auth.allowed) {
            await ghiNhatKyTaiAn(
                `🚨 **[CẢNH BÁO QC QUÉT/TẢI TRÁI PHÉP]** — \`${layGioNgayVN()}\`\n` +
                `👤 **${bietDanh}** (\`${discordId}\` | Role: ${bData.role || 'Trống'})\n` +
                `📚 Cố mở: **${info.tenGoc}** — Chap **${chap}** (Đã bị chặn)`
            );
            return { success: false, message: `🔒 ${auth.reason}` };
        }

        const parentFolderId = extractDriveId(info.linkDrive);
        if (!parentFolderId) return { success: false, message: '❌ Bộ truyện này chưa có Link Drive hợp lệ.' };

        const { uploadDrive } = getUploadDrive();
        const chapFolder = await findChildFolderInsensitive(uploadDrive, parentFolderId, [
            chap, `chap ${chap}`, `c${chap}`, `chapter ${chap}`
        ]);
        if (!chapFolder) {
            return { success: false, message: `❌ Không tìm thấy thư mục Chap "${chap}" trên Drive của bộ ${info.tenGoc}.` };
        }

        const rawSub = await findChildFolderInsensitive(uploadDrive, chapFolder.id, ['RAW']);
        const rawFiles = await listNonFolderFiles(uploadDrive, rawSub ? rawSub.id : chapFolder.id);
        const hasRaw = rawFiles.length > 0;

        const cleanSub = await findChildFolderInsensitive(uploadDrive, chapFolder.id, ['CLEAN']);
        const hasClean = cleanSub ? (await listNonFolderFiles(uploadDrive, cleanSub.id)).length > 0 : false;

        const typeSub = await findChildFolderInsensitive(uploadDrive, chapFolder.id, ['TYPE']);
        const hasType = typeSub ? (await listNonFolderFiles(uploadDrive, typeSub.id)).length > 0 : false;

        const editSub = await findChildFolderInsensitive(uploadDrive, chapFolder.id, ['EDIT']);
        const hasEdit = editSub ? (await listNonFolderFiles(uploadDrive, editSub.id)).length > 0 : false;

        return {
            success: true,
            options: { hasRaw, hasClean, hasType, hasEdit }
        };
    } catch (err) {
        return { success: false, message: '❌ Lỗi quét thư mục chap: ' + err.message };
    }
});

// 8.7. QC tải chọn lọc đúng các mục đã tick (chống leak: kiểm tra quyền + đóng mã MxxQ + log ẩn)
ipcMain.handle('download-qc-selected', async (event, payload) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const discordId = String((payload && payload.discordId) || '').replace(/['"\s]/g, '');
        const bietDanh = thanhVienMap[discordId];
        const bData = bankDataMap[discordId];
        if (!bietDanh || !bData) {
            return { success: false, message: '❌ ID Discord chưa được đăng ký trong hệ thống!' };
        }

        const truyen = String((payload && payload.truyen) || '').trim();
        const chap = String((payload && payload.chap) || '').trim();
        const selectedTargets = Array.isArray(payload.selectedTargets)
            ? payload.selectedTargets.map(s => String(s).toUpperCase())
            : [];

        if (!truyen || !chap || selectedTargets.length === 0) {
            return { success: false, message: '⚠️ Thiếu thông tin chap hoặc chưa chọn mục cần tải!' };
        }

        const info = thongTinMap[xoaRac(truyen)];
        if (!info) return { success: false, message: `❌ Không tìm thấy thông tin bộ truyện "${truyen}".` };

        const auth = await verifyQCAuthorizedForChapter(discordId, bietDanh, bData, info.tenGoc, chap);
        if (!auth.allowed) {
            await ghiNhatKyTaiAn(
                `🚨 **[CẢNH BÁO QC TẢI TRỘM CHAP KHÔNG ĐƯỢC GIAO]** — \`${layGioNgayVN()}\`\n` +
                `👤 **${bietDanh}** (\`${discordId}\` | Role: ${bData.role || 'Trống'})\n` +
                `📚 Định tải [${selectedTargets.join(' + ')}]: **${info.tenGoc}** — Chap **${chap}** (Đã bị chặn)`
            );
            return { success: false, message: `🔒 ${auth.reason}` };
        }

        const parentFolderId = extractDriveId(info.linkDrive);
        if (!parentFolderId) return { success: false, message: '❌ Bộ truyện này chưa có Link Drive hợp lệ.' };

        const pick = await dialog.showOpenDialog(mainWindow, {
            title: `Chọn thư mục lưu ${info.tenGoc} - Chap ${chap} (QC)`,
            properties: ['openDirectory', 'createDirectory']
        });
        if (pick.canceled || !pick.filePaths || pick.filePaths.length === 0) {
            return { success: false, message: '⚠️ Đã hủy thao tác tải xuống.' };
        }

        const { uploadDrive } = getUploadDrive();
        const chapFolder = await findChildFolderInsensitive(uploadDrive, parentFolderId, [
            chap, `chap ${chap}`, `c${chap}`, `chapter ${chap}`
        ]);
        if (!chapFolder) {
            return { success: false, message: `❌ Không tìm thấy thư mục Chap "${chap}" trên Drive.` };
        }

        const safeTruyen = info.tenGoc.replace(/[<>:"/\\|?*]/g, '_').trim();
        const safeChap = chap.replace(/[<>:"/\\|?*]/g, '_').trim();
        const rootDestDir = path.join(pick.filePaths[0], `${safeTruyen}_Chap_${safeChap}_QC`);

        const downloadJobs = [];
        const missingNotes = [];

        for (const target of selectedTargets) {
            if (target === 'RAW') {
                const rawSub = await findChildFolderInsensitive(uploadDrive, chapFolder.id, ['RAW']);
                const files = await listNonFolderFiles(uploadDrive, rawSub ? rawSub.id : chapFolder.id);
                if (files.length > 0) {
                    const dest = path.join(rootDestDir, 'RAW');
                    files.forEach(f => downloadJobs.push({ label: 'RAW', file: f, destDir: dest }));
                } else {
                    missingNotes.push('⚠️ Không có file RAW.');
                }
            } else if (['CLEAN', 'TYPE', 'EDIT'].includes(target)) {
                const sub = await findChildFolderInsensitive(uploadDrive, chapFolder.id, [target]);
                if (sub) {
                    const files = await listNonFolderFiles(uploadDrive, sub.id);
                    if (files.length > 0) {
                        const dest = path.join(rootDestDir, target);
                        files.forEach(f => downloadJobs.push({ label: target, file: f, destDir: dest }));
                    } else {
                        missingNotes.push(`⚠️ Thư mục ${target} đang trống.`);
                    }
                } else {
                    missingNotes.push(`⚠️ Không tìm thấy thư mục ${target}.`);
                }
            }
        }

        if (downloadJobs.length === 0) {
            return { success: false, message: `❌ Không có file nào để tải!\n${missingNotes.join('\n')}` };
        }

        const wmCfg = ROLE_WM_CONFIG.QC;
        const wmCode = `M${bData.row}${wmCfg.suffix}`;
        const savedCount = await executeDownloadJobs(uploadDrive, downloadJobs, wmCode, wmCfg.band, bData.row, 'qc');

        const countSummary = Object.entries(savedCount).map(([k, v]) => `${k}: ${v} file`).join(' | ');
        await ghiNhatKyTaiAn(
            `👁️ **[LOG TẢI QC]** — \`${layGioNgayVN()}\`\n` +
            `👤 **${bietDanh}** (\`${discordId}\` | Mã mờ: \`${wmCode}\` | Role: ${bData.role || 'QC'})\n` +
            `📚 **${info.tenGoc}** — Chap **${chap}**\n` +
            `📦 Đã chọn tải: **${selectedTargets.join(' + ')}** (${countSummary})`
        );

        shell.openPath(rootDestDir).catch(() => {});

        const detailLines = Object.entries(savedCount).map(([k, v]) => `- 📂 ${k}: **${v} file**`);
        let summary = `✅ Tải xong cho **QC (${info.tenGoc} - Chap ${chap})**:\n${detailLines.join('\n')}`;
        if (missingNotes.length > 0) summary += `\n\n${missingNotes.join('\n')}`;
        summary += `\n📁 Thư mục lưu: ${rootDestDir}`;

        return { success: true, message: summary };
    } catch (err) {
        return { success: false, message: '❌ Lỗi tải sản phẩm QC: ' + err.message };
    }
});

// --- ADMIN: TRA CỨU MÃ TRUY VẾT ---
ipcMain.handle('tra-cuu-ma-truy-vet', async (event, rawCode) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();
        const cleaned = String(rawCode || '').trim().toUpperCase();
        const rowNum = parseInt(cleaned.replace(/[^\d]/g, ''), 10);
        if (!rowNum) return { success: false, message: '⚠️ Vui lòng nhập mã hợp lệ (VD: M14, M14C, M14T, M14Q).' };

        const suffixMap = {
            R: 'Trans (tải RAW)',
            C: 'Clean (tải RAW)',
            T: 'Type (tải RAW + CLEAN)',
            Q: 'QC (tải hàng kiểm duyệt)',
            F: 'Fix (tải hàng sửa lỗi)'
        };
        const suffixMatch = cleaned.match(/\d+([RCTQF])$/);
        const stageText = suffixMatch ? suffixMap[suffixMatch[1]] : 'Không rõ hậu tố (bản cũ)';

        for (const [dId, info] of Object.entries(bankDataMap)) {
            if (info.row === rowNum) {
                const name = thanhVienMap[dId] || 'Không rõ';
                return {
                    success: true,
                    message: `🎯 **KẾT QUẢ TRA CỨU MÃ ${cleaned}:**\n👤 Biệt danh: **${name}**\n🆔 Discord ID: \`${dId}\`\n📧 Email: ${info.email || 'Chưa ghi'}\n🏷️ Role bảng TV: ${info.role || 'Chưa ghi'}\n📥 Khâu tải file: **${stageText}**\n📍 Dòng số **${rowNum}** trên tab Thanh_Vien`
                };
            }
        }
        return { success: false, message: `❌ Không tìm thấy thành viên nào ứng với mã M${rowNum}.` };
    } catch (err) {
        return { success: false, message: '❌ Lỗi tra cứu: ' + err.message };
    }
});

// ============================================================================
// 9. ADMIN: KHÓA QUYỀN DRIVE TRỰC TIẾP THEO LINK HOẶC TOÀN BỘ KHO TRUYỆN
// ============================================================================
async function getAllDriveClientsWithEmail() {
    const tokens = refreshTokens.length > 0 ? refreshTokens : [null];
    const list = [];
    for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        let client = drive;
        if (token) {
            const authClient = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, "https://developers.google.com/oauthplayground");
            authClient.setCredentials({ refresh_token: token });
            client = google.drive({ version: 'v3', auth: authClient });
        }
        let email = '';
        let rootId = '';
        try {
            const [about, rootRes] = await Promise.all([
                client.about.get({ fields: 'user(emailAddress)' }),
                client.files.get({ fileId: 'root', fields: 'id' })
            ]);
            email = (about?.data?.user?.emailAddress || '').toLowerCase().trim();
            rootId = rootRes?.data?.id || '';
        } catch (e) {}
        list.push({ accNum: i + 1, client, email, rootId });
    }
    return list;
}

async function getFolderFullInfo(clientEntries, folderId) {
    let name = '';
    const parentSet = new Set();
    const ownerEmails = new Set();

    for (const entry of clientEntries) {
        try {
            const res = await entry.client.files.get({
                fileId: folderId,
                fields: 'id, name, parents, owners(emailAddress)',
                supportsAllDrives: true
            });
            const d = res.data || {};
            if (!name && d.name) name = d.name;
            if (Array.isArray(d.parents)) d.parents.forEach(p => parentSet.add(p));
            if (Array.isArray(d.owners)) {
                d.owners.forEach(o => {
                    if (o.emailAddress) ownerEmails.add(o.emailAddress.toLowerCase().trim());
                });
            }
        } catch (e) {}
    }
    return { id: folderId, name: name || folderId, parents: Array.from(parentSet), ownerEmails };
}

async function listAllPermissions(client, folderId) {
    let perms = [], pt = null;
    do {
        const res = await client.permissions.list({
            fileId: folderId,
            fields: 'nextPageToken, permissions(id, type, role, emailAddress)',
            pageSize: 100,
            pageToken: pt,
            supportsAllDrives: true
        });
        perms = perms.concat(res.data.permissions || []);
        pt = res.data.nextPageToken;
    } while (pt);
    return perms;
}

async function lockSingleFolder(clientEntries, folderId, whitelistEmails, errorSamples) {
    let removedAnyone = 0;
    let removedUsers = 0;

    const meta = await getFolderFullInfo(clientEntries, folderId);

    const orderedEntries = [
        ...clientEntries.filter(e => e.email && meta.ownerEmails.has(e.email)),
        ...clientEntries.filter(e => !e.email || !meta.ownerEmails.has(e.email))
    ];

    let permList = null;
    for (const entry of orderedEntries) {
        try {
            permList = await listAllPermissions(entry.client, folderId);
            break;
        } catch (e) {}
    }

    if (!permList) {
        return { ok: false, removedAnyone: 0, removedUsers: 0, name: meta.name };
    }

    for (const p of permList) {
        if (p.role === 'owner') continue;

        const isPublic = (p.type === 'anyone' || p.type === 'domain');
        const emailLower = (p.emailAddress || '').toLowerCase().trim();
        const isUnauthorizedUser = ((p.type === 'user' || p.type === 'group') && (!emailLower || !whitelistEmails.has(emailLower)));

        if (!isPublic && !isUnauthorizedUser) continue;

        let deleted = false;
        let lastErr = '';
        for (const entry of orderedEntries) {
            try {
                await entry.client.permissions.delete({
                    fileId: folderId,
                    permissionId: p.id,
                    supportsAllDrives: true
                });
                deleted = true;
                break;
            } catch (e) {
                lastErr = e.message || String(e);
            }
        }

        if (deleted) {
            if (isPublic) removedAnyone++;
            else removedUsers++;
            await new Promise(r => setTimeout(r, 120));
        } else if (lastErr && errorSamples.size < 8) {
            errorSamples.add(`[${meta.name}] ${emailLower || p.type}: ${lastErr}`);
        }
    }

    return { ok: true, removedAnyone, removedUsers, name: meta.name };
}

async function listSubFoldersOnly(driveClient, parentId) {
    let folders = [], pt = null;
    do {
        const res = await driveClient.files.list({
            q: `'${parentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
            fields: 'nextPageToken, files(id, name)',
            pageSize: 1000,
            pageToken: pt,
            supportsAllDrives: true,
            includeItemsFromAllDrives: true
        });
        folders = folders.concat(res.data.files || []);
        pt = res.data.nextPageToken;
    } while (pt);
    return folders;
}

ipcMain.handle('khoa-toan-bo-drive', async (event, payload) => {
    try {
        if (!isDataLoaded) await taiDuLieuHeThong();

        const extraEmailsRaw = String((payload && payload.extraEmails) || '');
        const directLinkRaw = String((payload && payload.directLink) || '').trim();
        const deepScan = Boolean(payload && payload.deepScan);

        const clientEntries = await getAllDriveClientsWithEmail();
        const myDriveRootIds = new Set(clientEntries.map(e => e.rootId).filter(Boolean));
        const whitelistEmails = new Set();

        extraEmailsRaw
            .split(/[,;\n\s]+/)
            .map(e => e.trim().toLowerCase())
            .filter(e => e.includes('@'))
            .forEach(e => whitelistEmails.add(e));

        clientEntries.forEach(e => {
            if (e.email) whitelistEmails.add(e.email);
        });

        let totalFoldersLocked = 0;
        let totalAnyoneRemoved = 0;
        let totalUsersRemoved = 0;
        const errorSamples = new Set();

        // CHẾ ĐỘ 1: KHÓA TRỰC TIẾP ĐÚNG LINK FOLDER ĐÃ DÁN
        if (directLinkRaw) {
            const targetIds = directLinkRaw
                .split(/[,;\n\s]+/)
                .map(s => extractDriveId(s.trim()))
                .filter(Boolean);

            if (targetIds.length === 0) {
                return { success: false, message: '❌ Link folder Drive dán vào không hợp lệ!' };
            }

            const lockedNames = [];
            for (let i = 0; i < targetIds.length; i++) {
                const fid = targetIds[i];
                if (mainWindow) {
                    mainWindow.webContents.send('lock-progress', {
                        current: i + 1,
                        total: targetIds.length,
                        label: `Đang khóa trực tiếp folder ${fid}...`
                    });
                }

                const res = await lockSingleFolder(clientEntries, fid, whitelistEmails, errorSamples);
                if (res.ok) {
                    totalFoldersLocked++;
                    totalAnyoneRemoved += res.removedAnyone;
                    totalUsersRemoved += res.removedUsers;
                    lockedNames.push(`${res.name} (gỡ ${res.removedUsers} Gmail, ${res.removedAnyone} link công khai)`);

                    if (deepScan) {
                        const subFolders = await listSubFoldersOnly(clientEntries[0].client, fid);
                        for (let j = 0; j < subFolders.length; j++) {
                            const sf = subFolders[j];
                            if (mainWindow) {
                                mainWindow.webContents.send('lock-progress', {
                                    current: j + 1,
                                    total: subFolders.length,
                                    label: `[Thư mục con] ${sf.name}`
                                });
                            }
                            const sRes = await lockSingleFolder(clientEntries, sf.id, whitelistEmails, errorSamples);
                            if (sRes.ok) {
                                totalFoldersLocked++;
                                totalAnyoneRemoved += sRes.removedAnyone;
                                totalUsersRemoved += sRes.removedUsers;
                            }
                        }
                    }
                } else {
                    errorSamples.add(`Không đọc được quyền của folder ID ${fid} (kiểm tra xem acc tool có phải Owner/Editor không).`);
                }
            }

            let msg = `🔒 **ĐÃ KHÓA TRỰC TIẾP FOLDER HOÀN TẤT!**\n` +
                      `- 🗂️ Đã xử lý: **${lockedNames.length > 0 ? lockedNames.join(' | ') : 'Không thành công'}**\n` +
                      `- 📁 Tổng thư mục đã kiểm tra: **${totalFoldersLocked}**\n` +
                      `- 🌐 Đã tắt link công khai (Anyone): **${totalAnyoneRemoved} lượt**\n` +
                      `- 👤 Đã gỡ quyền Gmail thành viên: **${totalUsersRemoved} lượt**\n` +
                      `- 🛡️ Email giữ lại: ${Array.from(whitelistEmails).join(', ')}`;

            if (errorSamples.size > 0) {
                msg += `\n\n⚠️ **Chi tiết lỗi Google Drive:**\n- ${Array.from(errorSamples).join('\n- ')}`;
            }
            return { success: true, message: msg };
        }

        // CHẾ ĐỘ 2: QUÉT TOÀN BỘ KHO TRUYỆN + TỰ LEO NGƯỢC THƯ MỤC CHA
        const seenIds = new Set();
        const seriesList = [];
        for (const info of Object.values(thongTinMap)) {
            const fid = extractDriveId(info.linkDrive);
            if (fid && !seenIds.has(fid)) {
                seenIds.add(fid);
                seriesList.push({ tenGoc: info.tenGoc, folderId: fid });
            }
        }

        if (seriesList.length === 0) {
            return { success: false, message: '❌ Không tìm thấy Link Drive bộ truyện nào trong bảng Thong_Tin_Truyen!' };
        }

        const ancestorMap = new Map();
        const visitedForClimb = new Set();

        async function collectAncestors(folderId, depth) {
            if (depth > 8 || visitedForClimb.has(folderId)) return;
            visitedForClimb.add(folderId);
            const info = await getFolderFullInfo(clientEntries, folderId);
            for (const pid of info.parents) {
                if (!pid || myDriveRootIds.has(pid)) continue;
                const pInfo = await getFolderFullInfo(clientEntries, pid);
                const prev = ancestorMap.get(pid);
                if (!prev || depth > prev.depth) {
                    ancestorMap.set(pid, { id: pid, name: pInfo.name, depth });
                }
                await collectAncestors(pid, depth + 1);
            }
        }

        for (let i = 0; i < seriesList.length; i++) {
            await collectAncestors(seriesList[i].folderId, 1);
        }

        const sortedAncestors = Array.from(ancestorMap.values()).sort((a, b) => b.depth - a.depth);
        const lockedParentNames = [];
        for (const anc of sortedAncestors) {
            const aRes = await lockSingleFolder(clientEntries, anc.id, whitelistEmails, errorSamples);
            if (aRes.ok) {
                totalFoldersLocked++;
                totalAnyoneRemoved += aRes.removedAnyone;
                totalUsersRemoved += aRes.removedUsers;
                lockedParentNames.push(`${anc.name} (gỡ ${aRes.removedUsers} Gmail)`);
            }
        }

        let failedSeries = [];
        for (let i = 0; i < seriesList.length; i++) {
            const s = seriesList[i];
            if (mainWindow) {
                mainWindow.webContents.send('lock-progress', {
                    current: i + 1,
                    total: seriesList.length,
                    label: s.tenGoc
                });
            }
            const rootRes = await lockSingleFolder(clientEntries, s.folderId, whitelistEmails, errorSamples);
            if (!rootRes.ok) { failedSeries.push(s.tenGoc); continue; }
            totalFoldersLocked++;
            totalAnyoneRemoved += rootRes.removedAnyone;
            totalUsersRemoved += rootRes.removedUsers;

            if (deepScan) {
                try {
                    const chapFolders = await listSubFoldersOnly(clientEntries[0].client, s.folderId);
                    for (const cf of chapFolders) {
                        const cRes = await lockSingleFolder(clientEntries, cf.id, whitelistEmails, errorSamples);
                        if (cRes.ok) {
                            totalFoldersLocked++;
                            totalAnyoneRemoved += cRes.removedAnyone;
                            totalUsersRemoved += cRes.removedUsers;
                        }
                    }
                } catch (e) {}
            }
        }

        let msg = `🔒 **ĐÃ KHÓA QUYỀN DRIVE HOÀN TẤT!**\n` +
                  `- 🗂️ Thư mục cha đã khóa: **${lockedParentNames.length > 0 ? lockedParentNames.join(' → ') : 'Không có'}**\n` +
                  `- 📚 Số bộ truyện đã quét: **${seriesList.length}**\n` +
                  `- 📁 Tổng thư mục đã kiểm tra: **${totalFoldersLocked}**\n` +
                  `- 🌐 Đã tắt link công khai (Anyone): **${totalAnyoneRemoved} lượt**\n` +
                  `- 👤 Đã gỡ quyền Gmail thành viên: **${totalUsersRemoved} lượt**\n` +
                  `- 🛡️ Email giữ lại: ${Array.from(whitelistEmails).join(', ')}`;

        if (errorSamples.size > 0) msg += `\n\n⚠️ **Chi tiết lỗi Google Drive:**\n- ${Array.from(errorSamples).join('\n- ')}`;
        if (failedSeries.length > 0) msg += `\n\n⚠️ **Không đọc được quyền (${failedSeries.length} bộ):**\n- ${failedSeries.join('\n- ')}`;
        return { success: true, message: msg };
    } catch (err) {
        return { success: false, message: '❌ Lỗi khóa quyền Drive: ' + err.message };
    }
});
