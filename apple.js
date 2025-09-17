// appleStockWatcher.js
const axios = require("axios");
const cheerio = require("cheerio");
const nodemailer = require("nodemailer");

// ===== 配置区域 =====
// 苹果库存查询接口（替换 partNumber 和 location 为目标型号/地区）
// 17pro银色 MG8T4CH  深蓝色 MG8V4CH
const url =
  "https://www.apple.com.cn/shop/fulfillment-messages?pl=true&parts.0=MG8T4CH%2FA&location=%E6%B5%99%E6%B1%9F%20%E5%AE%81%E6%B3%A2%20%E6%B1%9F%E5%8C%97%E5%8C%BA";
// "https://www.apple.com.cn/shop/fulfillment-messages?pl=true&parts.0=MG8T4CH%2FA&location=%E6%B5%99%E6%B1%9F%20%E6%9D%AD%E5%B7%9E";
// 邮件发送配置
const transporter = nodemailer.createTransport({
  service: "QQ", // 使用 163 邮箱服务（可换成 Gmail, QQ 等）
  auth: {
    user: "745737762@qq.com", // 你的邮箱
    pass: "kzyefdyootqzbfed", // 你的邮箱授权码（非登录密码）
  },
});

const toEmail = "target_email@example.com"; // 收件人邮箱

// ===== 检测逻辑 =====
async function checkStock() {
  try {
    const { data } = await axios.get(url);
    const stores = data?.body?.content?.pickupMessage?.stores || [];
    let availableStores = [];

    stores.forEach((store) => {
      const availability = store.partsAvailability?.["MG8T4CH/A"];

      // 提取距离并过滤（只保留小于135km的门店）
      const distanceStr = store.storeDistanceWithUnit;
      let distance = 0;
      if (distanceStr) {
        // 提取数字部分，支持km和其他单位
        const match = distanceStr.match(/([0-9.]+)\s*km/i);
        if (match) {
          distance = parseFloat(match[1]);
        }
      }
      // 只处理有货且距离小于135km的门店
      if (availability?.pickupDisplay === "available" && distance < 134) {
        availableStores.push({
          name: store.storeName,
          quote: availability.pickupSearchQuote,
          distance: distanceStr, // 保留原始距离信息用于显示
        });
      }
    });

    if (availableStores.length > 0) {
      console.log("有货啦！", availableStores);

      // 发送邮件
      const mailOptions = {
        from: '"通知机器人" <745737762@qq.com>',
        to: "745737762@qq.com", // 目标邮箱
        subject: "iPhone 17 Pro 有货提醒！",
        text: `以下门店有货（距离小于135km）：\n${availableStores
          .map((s) => `${s.name} (${s.distance}): ${s.quote}`)
          .join("\n")}`,
      };

      await transporter.sendMail(mailOptions);
      console.log("邮件已发送！");
      process.exit(0); // 发送后退出，不再轮询
    } else {
      console.log(new Date().toLocaleTimeString(), "暂无库存...");
    }
  } catch (err) {
    console.error("查询出错:", err);
  }
}

// 每隔 1 分钟检测一次
setInterval(checkStock, 5 * 1000);

// 立即运行一次
checkStock();
