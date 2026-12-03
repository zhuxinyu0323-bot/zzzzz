# ZZ 电竞 RANDOM DRAW

纯静态前端电竞抽签网站，默认支持 16 支战队。无需安装构建工具，直接本地启动，也可以免费托管到 Cloudflare Pages、Netlify 或 GitHub Pages。

## 已实现

- 黑紫蓝霓虹电竞风格，适配桌面与手机，提供直播展示用的抽签动画。
- 逐队录入或批量粘贴，校验队伍数量和重复队名。
- 使用浏览器 Web Crypto 安全随机源与 Fisher–Yates 洗牌生成对阵。
- 自动生成 16 强、八强、半决赛、决赛淘汰赛图，可逐场点击记录胜者。
- 锁定按钮确认后冻结编辑，保存结果并生成 SHA-256 校验码。
- 导出 PNG 对阵图；已接入 Supabase，锁定赛事可供所有访客查看。
- 预留 2–64 队配置项与数据库容量，方便未来扩大赛事规模。

## 第一步：本地试用

最简单的方法是在 VS Code 中用 Live Server 扩展打开 `index.html`。如果已安装 Python，也可以在项目目录运行：

```powershell
python -m http.server 8000
```

然后打开 <http://localhost:8000>。也可以使用 VS Code 的 Live Server 打开 `index.html`。不建议直接双击 `index.html`，因为浏览器对 `file://` 下的 Web Crypto API 有限制。

## 第二步：手动测试流程

1. 点「载入示例队伍」，确认队伍计数为 16/16。
2. 点「开始随机抽签」，观看 8 组对阵逐一揭晓；完成后对阵图应显示首轮、八强、半决赛和决赛。
3. 点一组首轮中的队名，确认胜者进入下一轮；再连续记录胜者至冠军，或逐轮测试推进。
4. 点「导出对阵图」，确认下载 PNG 图片。
5. 点「锁定并公开结果」，确认后输入框被锁定、出现校验码，且刷新页面后抽签和锁定状态仍保留。
6. 点「公开抽签记录」的刷新按钮，确认已锁定赛事出现。
7. 清空名单后，用批量粘贴输入 16 行队名并导入；检查队名、队数和再次抽签。
8. 缩窄浏览器窗口，检查手机布局及对阵图横向滚动。

## 第三步：跨设备公开记录

线上站点已连接到 Supabase 项目 `zz-esports-random-draw`（东京区域）。所有访客可读取赛事记录；浏览器只可插入新记录，不能更新或删除已发布记录。项目设置保存在 `config.js`。

若要在自己的 Supabase 项目中重建：

1. 在 Supabase SQL Editor 运行 `supabase/schema.sql`。
2. 在 Supabase Project Settings → API 中复制 Project URL 和 publishable key。**不要使用 `service_role` key**。
3. 在 `config.js` 填入：

```js
window.ZZ_DRAW_CONFIG = {
  supabaseUrl: "https://你的项目.supabase.co",
  supabaseAnonKey: "你的公开 publishable key",
  maxTeams: 16
};
```

5. 刷新网站。顶部状态应显示「公开云端」。用不同浏览器打开后，可查看同一赛事档案。

RLS 允许任何人读取以及新增记录，并拒绝访客更新、删除记录。当前锁定与 SHA-256 校验由浏览器端完成，适用于公开活动和防止日常误操作；如果赛事需要抵御恶意管理员/开发者伪造结果，应增加有权限的服务端签名或赛事主持人登录与审计日志。匿名写入的 Supabase 表也可能被垃圾记录灌入，正式大型赛事应加登录、限流或服务端写入。

## 第四步：发布到 Cloudflare Pages

1. 将此项目文件夹提交到 GitHub 仓库（可设为公开或私有）。
2. 登录 Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git。
3. 选择仓库。Framework preset 选择 **None**，Build command 留空。如果此文件夹就是仓库根目录，Build output directory 填 `.`；如果把整个工作区仓库连接上来，则填 `outputs/zz-esports-random-draw`。
4. 点 Save and Deploy，完成后使用 Cloudflare 提供的 `*.pages.dev` 地址访问。
5. 绑定自己的域名：Pages 项目 → Custom domains → Set up a custom domain，按提示配置 DNS。

也可以将项目文件夹直接拖到 Netlify 的手动部署页面，或把文件推送到 GitHub 并启用 GitHub Pages。无需环境变量，Supabase 配置写在 `config.js` 中；由于 `anon` key 本来就是公开客户端凭证，数据库访问安全由 RLS 策略保证。

## 目录结构

```text
index.html        页面结构
styles.css        电竞主题、动画和响应式样式
app.js            抽签、淘汰赛、锁定、导出、记录功能
config.js         Supabase 与队伍数量配置
supabase/schema.sql  公共赛事记录表及安全策略
```

