const TelegramBot = require("node-telegram-bot-api");
const express = require("express");
const fetch = require("node-fetch");

// =====================
// 🔑 ISI LANGSUNG DI SINI
// =====================
const BOT_TOKEN = "8775373547:AAHiR8N4IaK5QhXp6e2j6EalPSI-NpX4BH4";
const VERCEL_TOKEN = "vcp_4ks5WeH97PlT2waxk9DGCqk0b6HrBh21YPl6vIHAqPSBfHOepN2N8fTA";

const bot = new TelegramBot(BOT_TOKEN, { polling: true });
const app = express();

const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.send("🚀 VikkDeploy Bot Running on Railway");
});

app.listen(PORT, () => {
  console.log("Server running...");
});

let userState = {};

// START
bot.onText(/\/start/, (msg) => {
  bot.sendMessage(
    msg.chat.id,
    "🚀 *VikkDeploy*\n\nDeploy ke Vercel langsung dari Telegram.\n\nKlik tombol untuk mulai.",
    {
      parse_mode: "Markdown",
      reply_markup: {
        inline_keyboard: [
          [{ text: "🔥 START DEPLOY", callback_data: "start" }]
        ]
      }
    }
  );
});

// BUTTON
bot.on("callback_query", (query) => {
  const chatId = query.message.chat.id;

  if (query.data === "start") {
    userState[chatId] = { step: "name" };
    bot.sendMessage(chatId, "📝 Masukkan *Nama Project*:", {
      parse_mode: "Markdown"
    });
  }
});

// MESSAGE HANDLER
bot.on("message", async (msg) => {
  const chatId = msg.chat.id;
  if (!userState[chatId]) return;

  // STEP 1: Nama
  if (userState[chatId].step === "name" && msg.text) {
    const project = msg.text.replace(/\s+/g, "-").toLowerCase();
    userState[chatId] = { step: "file", project };

    bot.sendMessage(chatId, "📁 Kirim file *.html*", {
      parse_mode: "Markdown"
    });
  }

  // STEP 2: Upload File
  if (msg.document && userState[chatId]?.step === "file") {
    bot.sendMessage(chatId, "⚙️ Deploying ke Vercel...\n⏳ Mohon tunggu...");

    try {
      const fileInfo = await bot.getFile(msg.document.file_id);
      const fileUrl = `https://api.telegram.org/file/bot${BOT_TOKEN}/${fileInfo.file_path}`;

      const response = await fetch(fileUrl);
      const buffer = await response.buffer();

      const vercelRes = await fetch(
        "https://api.vercel.com/v13/deployments",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${VERCEL_TOKEN}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: userState[chatId].project,
            files: [
              {
                file: "index.html",
                data: buffer.toString("base64"),
                encoding: "base64"
              }
            ]
          })
        }
      );

      const data = await vercelRes.json();

      if (data.url) {
        const deployUrl = `https://${data.url}`;

        bot.sendMessage(
          chatId,
          `✅ *Deploy Berhasil!*\n\n🌐 ${deployUrl}`,
          {
            parse_mode: "Markdown",
            reply_markup: {
              inline_keyboard: [
                [{ text: "🌍 Buka Website", url: deployUrl }]
              ]
            }
          }
        );
      } else {
        bot.sendMessage(chatId, "❌ Gagal deploy. Cek API Key.");
      }

    } catch (err) {
      bot.sendMessage(chatId, "❌ Error saat deploy.");
    }

    delete userState[chatId];
  }
});

console.log("🤖 VikkDeploy Active");