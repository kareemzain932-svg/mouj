const nodemailer = require('nodemailer');
const cron = require('node-cron');
const fs = require('fs');
const path = require('path');

// Configuration - REQUESTED FROM USER
const CONFIG = {
    senderEmail: 'zainxbox114@gmail.com', // Assuming same as recipient for now, can be changed
    recipientEmail: 'zainxbox114@gmail.com',
    appPassword: 'rxbm jjov ndyp qcmu',
    dbPath: path.join(__dirname, 'hotel.db'), // Corrected to match actual DB name
    localBackupDir: path.join(__dirname, 'backups')
};

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: CONFIG.senderEmail,
        pass: CONFIG.appPassword
    }
});

function createLocalBackup(date) {
    try {
        if (!fs.existsSync(CONFIG.localBackupDir)) {
            fs.mkdirSync(CONFIG.localBackupDir, { recursive: true });
        }
        const backupPath = path.join(CONFIG.localBackupDir, `hotel_backup_${date}.db`);
        fs.copyFileSync(CONFIG.dbPath, backupPath);
        console.log(`Local backup created: ${backupPath}`);
        return backupPath;
    } catch (error) {
        console.error('Local backup failed:', error);
        return null;
    }
}

function sendBackup() {
    console.log('Starting daily backup process...');

    const date = new Date().toISOString().split('T')[0];

    // 1. Create Local Backup
    createLocalBackup(date);

    // 2. Send Email Backup
    const backupName = `hotel_backup_${date}.db`;

    const mailOptions = {
        from: CONFIG.senderEmail,
        to: CONFIG.recipientEmail,
        subject: `Daily Database Backup - ${date}`,
        text: `Attached is the daily backup of the Hotel Management System database for ${date}.`,
        attachments: [
            {
                filename: backupName,
                path: CONFIG.dbPath
            }
        ]
    };

    transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
            console.error('Error sending backup email:', error);
        } else {
            console.log('Backup email sent successfully:', info.response);
        }
    });
}

function initBackupService() {
    // Schedule task to run at 22:00 (10:00 PM) every day
    // Cron format: Minute Hour Day Month Weekday
    cron.schedule('0 22 * * *', () => {
        console.log('Running scheduled daily backup...');
        sendBackup();
    });

    console.log('Backup service initialized. Schedule: Daily at 22:00 (10:00 PM).');
}

module.exports = { initBackupService, sendBackup };
