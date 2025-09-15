const axios = require("axios");
const cheerio = require("cheerio");
const nodemailer = require("nodemailer");
const cron = require("node-cron");

const url = "https://sxzzlljyb.hactcm.edu.cn/mkszy/tzgg.htm";

// 邮件配置
const transporter = nodemailer.createTransport({
  service: "QQ", // 使用 163 邮箱服务（可换成 Gmail, QQ 等）
  auth: {
    user: "745737762@qq.com", // 你的邮箱
    pass: "kzyefdyootqzbfed", // 你的邮箱授权码（非登录密码）
  },
});

// 发送邮件
async function sendEmail(content) {
  const mailOptions = {
    from: '"通知机器人" <745737762@qq.com>',
    to: "745737762@qq.com, 1505587676@qq.com", // 目标邮箱
    subject: "关键词匹配通知",
    text: `检测到包含 "2025" 和 "复试" 的内容:\n\n${content}`,
    html: `<p>检测到包含 <b>2025</b> 和 <b>复试</b> 的内容:</p><p>${content}</p>`,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log("邮件发送成功！");
  } catch (error) {
    console.error("邮件发送失败:", error);
  }
}
function getNowTime() {
  return new Date().toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" });
}
// 轮询任务
async function checkKeywords() {
  console.log(`[${getNowTime()}] 执行关键词查询...`);

  try {
    const { data } = await axios.get(url);
    const $ = cheerio.load(data);
    let found = false;
    let emailContent = "";

    const promises = $("a")
      .map(async (_, el) => {
        const text = $(el).text().trim();
        const relativeHref = $(el).attr("href"); // 获取相对路径
        if (text.includes("2025") && text.includes("复试") && relativeHref) {
          found = true;
          const fullUrl = new URL(relativeHref, url).href; // 拼接完整 URL
          emailContent += `<p><a href="${fullUrl}" target="_blank">${text}</a></p>\n`; // 形成超链接
        }
      })
      .get();

    await Promise.all(promises);

    if (found) {
      await sendEmail(emailContent); // 发送包含链接的邮件
      console.log(`[${getNowTime()}] 匹配到内容并已发送邮件！`);
    } else {
      console.log(`[${getNowTime()}] 未匹配到关键词，继续监控...`);
    }
  } catch (error) {
    console.error(`[${getNowTime()}] 请求失败:`, error);
  }
}

// 设置定时任务（每 10 分钟执行一次）
cron.schedule("*/10 * * * *", () => {
  console.log("执行定时查询...");
  checkKeywords();
});

// 启动时先执行一次
checkKeywords();
