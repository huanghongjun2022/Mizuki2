# Mizuki 博客完整使用说明

本文覆盖本地开发、站点配置、文章编写、在线编辑、内容分离、构建部署和常见问题。Mizuki 使用 Astro 生成静态站点，文章和页面数据在构建阶段读取，生产环境不依赖数据库。

## 1. 项目结构

| 路径 | 用途 |
| --- | --- |
| src/content/posts/ | Markdown 和 MDX 文章 |
| src/content/spec/ | About 等特殊页面的 Markdown 内容 |
| src/data/ | 番剧、项目、技能、友链、时间线等结构化数据 |
| src/config/ | 站点、导航、评论、音乐、分享等配置 |
| src/components/ | Astro、Svelte 界面组件 |
| src/pages/ | 页面和静态 API 路由 |
| public/ | 不经过 Astro 处理的公共文件 |
| scripts/ | 内容同步、创建文章和构建辅助脚本 |
| docs/ | 项目文档和写作指南 |
| .github/workflows/ | GitHub Actions 工作流 |

博客默认输出到 dist/，部署平台只需要发布这个目录。

## 2. 环境准备

建议使用以下工具：

- Node.js 20 或更高版本
- pnpm 11
- Git

检查版本：

~~~bash
node --version
pnpm --version
git --version
~~~

Windows PowerShell、macOS 和 Linux 的命令基本一致。

## 3. 获取项目并启动

~~~bash
git clone https://github.com/huanghongjun2022/Mizuki.git
cd Mizuki
pnpm install
~~~

复制环境变量示例：

~~~powershell
Copy-Item .env.example .env
~~~

macOS 和 Linux 使用：

~~~bash
cp .env.example .env
~~~

默认配置使用仓库内文章，不需要开启内容分离。启动开发服务器：

~~~bash
pnpm dev
~~~

打开 http://localhost:3000/。停止服务器可以在终端按 Ctrl+C。

## 4. 第一次配置

### 4.1 站点信息

编辑 src/config/siteConfig.ts：

~~~ts
export const siteConfig = {
  title: "我的博客",
  subtitle: "记录技术和生活",
  siteURL: "https://example.com/",
  lang: "zh_CN",
  timeZone: "Asia/Shanghai",
};
~~~

常用配置包括站点标题、站点 URL、默认语言、时区、特色页面、横幅、壁纸、主题色、字体和评论配置。siteURL 要填写最终域名并保留结尾斜杠。

### 4.2 导航栏

编辑 src/config/navBarConfig.ts：

~~~ts
{
  name: "笔记",
  url: "/notes/",
  icon: "material-symbols:menu-book",
}
~~~

外部链接需要设置 external：

~~~ts
{
  name: "GitHub",
  url: "https://github.com/your-name/your-repo",
  external: true,
  icon: "fa7-brands:github",
}
~~~

### 4.3 在线编辑器配置

在线编辑器从 /api/editor-posts.json 读取公开文章。部署自己的仓库时，在 .env 中配置：

~~~env
PUBLIC_GITHUB_REPOSITORY=your-name/your-mizuki-repo
PUBLIC_GITHUB_BRANCH=main
PUBLIC_GITHUB_CONTENT_PATH=src/content/posts
~~~

如果文章放在独立内容仓库，PUBLIC_GITHUB_CONTENT_PATH 填写内容仓库里的文章目录，例如 posts。GitHub 账户需要拥有目标仓库的写权限，才能提交修改。

## 5. 写文章

### 5.1 创建文章

~~~bash
pnpm new-post -- hello-mizuki
~~~

脚本会在 src/content/posts/hello-mizuki.md 创建基础文件，也可以直接创建 Markdown 文件。

### 5.2 文章目录

简单文章使用单个文件：

~~~text
src/content/posts/hello-mizuki.md
~~~

需要封面和本地图片时使用目录文章：

~~~text
src/content/posts/hello-mizuki/
├── index.md
├── cover.webp
└── diagram.webp
~~~

目录文章的地址使用目录名。

### 5.3 Front Matter

最小文章只需要 title 和 published：

~~~yaml
---
title: "我的第一篇文章"
published: 2026-12-26
---
~~~

常用完整写法：

~~~yaml
---
title: "我的第一篇文章"
published: 2026-12-26T20:00:00+08:00
updated: 2026-12-27
description: "用于文章卡片、搜索和 SEO 的摘要。"
image: ./cover.webp
tags: [Astro, Mizuki]
category: 技术
draft: false
pinned: false
comment: true
lang: zh_CN
author: "你的名字"
sourceLink: "https://example.com/reference"
licenseName: "CC BY-NC-SA 4.0"
licenseUrl: "https://creativecommons.org/licenses/by-nc-sa/4.0/"
---
~~~

字段说明：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| title | string | 必填，文章标题 |
| published | date | 必填，发布日期或带时区的时间 |
| updated | date | 最后更新时间 |
| draft | boolean | true 时生产环境不显示 |
| description | string | 卡片、搜索、Feed 和 SEO 摘要 |
| image | string | 相对路径、public 根路径或远程 URL |
| tags | string[] | 标签列表 |
| category | string | 分类名称 |
| lang | string | 文章语言 |
| pinned | boolean | 置顶文章 |
| priority | number | 置顶排序，数值越小越靠前 |
| comment | boolean | 是否显示评论区 |
| author | string | 作者署名 |
| sourceLink | string | 来源或参考链接 |
| licenseName | string | 许可证名称 |
| licenseUrl | string | 许可证链接 |
| encrypted | boolean | 开启浏览器端密码保护 |
| password | string | 加密文章密码 |
| passwordHint | string | 密码输入框附近的提示 |
| hideHomeContent | boolean | 隐藏首页和列表摘要 |
| alias | string | /posts/ 下的备用地址 |
| permalink | string | 根路径下的自定义地址，优先级高于 alias |

日期字段使用 published 和 updated，不要新增旧版本中的 date 或 pubDate 字段。

草稿示例：

~~~yaml
draft: true
~~~

置顶示例：

~~~yaml
pinned: true
priority: 1
~~~

备用地址：

~~~yaml
alias: "my-article"
~~~

此时文章地址为 /posts/my-article/。根路径地址使用 permalink，例如 permalink: "notes/my-article"。两种地址都不要带开头或结尾斜杠，并确保全站唯一。

## 6. Markdown 和 MDX

### 6.1 提示块

~~~markdown
:::note[说明]
这里是一段说明。
:::

:::warning[注意]
这里是一段警告。
:::
~~~

常用类型有 note、tip、important、warning 和 caution。也支持 GitHub 风格提示：

~~~markdown
> [!NOTE]
> 这是一条说明。

> [!WARNING]
> 这是一条警告。
~~~

### 6.2 代码和数学公式

~~~~markdown
行内代码使用 const value = 1。

~~~ts
const message = "Hello Mizuki";
console.log(message);
~~~

行内公式是 $E = mc^2$。

$$
\int_0^1 x^2 dx = \frac{1}{3}
$$
~~~~

代码块由 Expressive Code 处理，支持语法高亮、复制、行号、代码组和长代码折叠。

### 6.3 Mermaid 和 PlantUML

~~~~markdown
~~~mermaid
graph LR
    A[写作] --> B[构建]
    B --> C[部署]
~~~
~~~~

~~~~markdown
~~~plantuml
@startuml
Alice -> Bob: Hello
@enduml
~~~
~~~~

PlantUML 默认会把源码发送到配置的公共渲染服务。图表中不要放密码、Token 或个人隐私。

### 6.4 GitHub 卡片、Wiki Link 和 Spoiler

~~~markdown
::github{repo="astro/astro"}

[[guide]]
[[guide#installation|阅读安装章节]]

答案是 :spoiler[隐藏文本]。
~~~

单独一行的 Wiki Link 会渲染为文章卡片，行内 Wiki Link 会渲染为站内链接。Spoiler 只是视觉遮罩，不提供访问控制。

### 6.5 图片和图片网格

文章目录中的图片：

~~~markdown
![架构图](./diagram.webp)
~~~

公共图片：

~~~markdown
![头像](/images/avatar.webp)
~~~

图片标题和宽度：

~~~markdown
![架构图 w-75%](./diagram.webp "系统架构")
~~~

显式控制图片网格：

~~~markdown
:::grid{columns="3" aspect="16/9" fit="cover"}
![第一张](./one.webp)

![第二张](./two.webp)
:::
~~~

columns 支持 1 到 6，fit 使用 cover 或 contain。连续的纯图片段落也会自动组成网格。

### 6.6 视频和 MDX

可以把 YouTube 或 Bilibili 提供的 Embed iframe 粘贴到 Markdown：

~~~html
<iframe
  width="100%"
  height="468"
  src="https://www.youtube.com/embed/VIDEO_ID"
  title="YouTube video"
  frameborder="0"
  allowfullscreen
></iframe>
~~~

MDX 可以导入 Astro 组件：

~~~mdx
import Notice from "../../components/Notice.astro";

<Notice title="提示" />
~~~

构建失败时优先检查导入路径、组件名称和 JSX 语法。

## 7. 在线编辑器

站内编辑器地址是 /editor/。

使用方式：

1. 从导航栏进入 Editor，或在文章页点击“在线编辑”。
2. 选择文章，编辑器会加载原始 Markdown。
3. 通过 Front Matter 面板修改标题、日期、标签、分类和草稿状态。
4. 使用编辑、分屏或预览模式检查内容。
5. 编辑内容会自动保存到当前浏览器的本地草稿。
6. 通过导出按钮保存 Markdown、HTML 或纯文本。
7. 已有文章可以点击 GitHub 按钮，在 GitHub 页面提交源文件修改。

编辑器列表只包含已发布且未加密的文章。草稿和加密文章不会通过公开 API 发送到浏览器。

Mizuki 是静态站点，编辑器不会直接写回服务器文件。GitHub 提交后，需要等待部署平台重新构建，线上页面才会更新。

### 7.1 单用户管理后台

部署到 Cloudflare Pages 后，可以使用 `/admin/editor/` 作为个人管理后台。后台使用管理员账号登录，通过 Pages Functions 调用 GitHub Contents API，把文章保存为 Git 提交。

在 Cloudflare Pages 的环境变量中配置：

~~~env
ADMIN_USERNAME=admin
ADMIN_PASSWORD=设置一个强密码
ADMIN_SESSION_SECRET=一段足够长的随机字符串
GITHUB_TOKEN=GitHub fine-grained token
GITHUB_REPOSITORY=huanghongjun2022/Mizuki2
GITHUB_BRANCH=main
GITHUB_CONTENT_PATH=src/content/posts
~~~

Token 需要对目标仓库拥有 Contents 的读写权限。登录页面只允许这一组管理员凭据进入，文章保存会直接提交到 GitHub，Cloudflare Pages 随后根据仓库更新重新部署。密码、Session Secret 和 Token 只填写在 Cloudflare 环境变量中，不要写入 `.env` 并提交到仓库。

## 8. 内容分离模式

默认模式把内容保存在代码仓库：

~~~env
ENABLE_CONTENT_SYNC=false
~~~

内容分离模式使用独立仓库：

~~~env
ENABLE_CONTENT_SYNC=true
CONTENT_REPO_URL=https://github.com/your-name/Mizuki-Content.git
CONTENT_DIR=./content
~~~

推荐的内容仓库结构：

~~~text
Mizuki-Content/
├── posts/
├── spec/
├── data/
├── images/
└── overrides/
~~~

同步关系：

| 内容仓库 | Mizuki 运行时目录 |
| --- | --- |
| posts/ | src/content/posts/ |
| spec/ | src/content/spec/ |
| data/ | src/data/ |
| images/ | public/images/ |
| overrides/ | src/config/overrides/ |

启用内容分离后，在内容仓库中编辑文章。不要直接编辑同步生成的 src/content/posts/，因为下次同步可能覆盖本地修改。

手动同步：

~~~bash
pnpm run sync-content
~~~

私有内容仓库需要给本地 Git、GitHub Actions、Vercel 或其他部署平台配置 SSH 密钥或访问 Token。不要把 Token 写进文章、提交记录或公开的 .env 文件。

## 9. 配置覆盖目录

长期维护自己的配置时，可以使用内容仓库的 overrides/：

~~~text
overrides/
├── siteConfig.ts
├── profileConfig.ts
└── navBarConfig.ts
~~~

项目会在构建前把覆盖文件同步到 src/config/overrides/。覆盖模块要保持原配置模块的导出名称和类型。

导出可迁移配置：

~~~bash
pnpm run export-config
~~~

生成文件后请检查内容，再提交到内容仓库。

## 10. 常用开发命令

| 命令 | 作用 |
| --- | --- |
| pnpm dev | 启动开发服务器 |
| pnpm build | 执行完整生产构建 |
| pnpm astro build | 只执行 Astro 静态构建 |
| pnpm preview | 预览 dist/ 构建结果 |
| pnpm check | 运行 Astro 诊断 |
| pnpm type-check | 运行 TypeScript 类型检查 |
| pnpm lint | 运行 Biome 检查 |
| pnpm format | 格式化 src/ |
| pnpm new-post -- name | 创建新文章 |
| pnpm run sync-content | 手动同步内容仓库 |
| pnpm run export-config | 导出配置覆盖文件 |
| pnpm test | 运行仓库已有测试 |

建议提交前执行：

~~~bash
pnpm check
pnpm type-check
pnpm build
~~~

完整 pnpm build 还会更新部分外部数据，并运行字体、全局样式和 Pagefind 检查。只检查 Astro 页面时可以使用 pnpm astro build。

## 11. 部署

### 11.1 GitHub Pages

.github/workflows/deploy.yml 会在 main 分支推送时运行：

1. 安装 Node.js 20 和 pnpm。
2. 安装依赖并执行 pnpm run build。
3. 把 dist/ 推送到 pages 分支。

配置步骤：

1. 将代码推送到自己的 GitHub 仓库。
2. 打开 Settings → Pages。
3. 选择 pages 分支的根目录。
4. 推送一次代码并等待 Actions 完成。
5. 把 src/config/siteConfig.ts 的 siteURL 改成实际地址。

使用其他默认分支时，需要同步修改 workflow 的触发分支。

### 11.2 Vercel

项目配置：

~~~text
Framework Preset: Astro
Install Command: pnpm install
Build Command: pnpm build
Output Directory: dist
~~~

本地内容模式不需要额外环境变量。内容分离模式需要添加 ENABLE_CONTENT_SYNC 和 CONTENT_REPO_URL。私有仓库还需要配置部署平台的访问权限。

### 11.3 Netlify 和 Cloudflare Pages

使用以下构建配置：

~~~text
Build command: pnpm build
Publish directory: dist
~~~

Node.js 版本使用 20 或更高版本。内容分离模式还要配置所需环境变量和认证信息。

### 11.4 内容更新后的自动部署

代码仓库和内容仓库分离时，可以使用 GitHub Repository Dispatch：

1. 创建有权限触发代码仓库 workflow 的 Token。
2. 保存为内容仓库的 DISPATCH_TOKEN Secret。
3. 在内容仓库 workflow 中填写代码仓库名称。
4. 在代码仓库 deploy workflow 中加入 repository_dispatch。
5. 推送内容仓库并检查两个仓库的 Actions。

具体示例见 docs/AUTO_BUILD_TRIGGER.md。

## 12. 发布前检查

1. title 和 published 已填写，日期格式正确。
2. draft 已设为 false。
3. 图片大小写和相对路径正确。
4. 提示块、代码围栏、Mermaid 和 PlantUML 块已闭合。
5. alias 和 permalink 没有重复。
6. MDX 导入路径在构建环境中有效。
7. 文章中没有密码、Token、私钥或其他敏感信息。
8. 本地执行 pnpm check、pnpm type-check 和 pnpm build。

## 13. 常见问题

### 页面启动但文章列表为空

确认文章在 src/content/posts/，文件扩展名是 .md 或 .mdx，Front Matter 至少包含 title 和 published。内容分离模式下执行 pnpm run sync-content，并检查 content/posts/ 是否存在。

### 文章在本地出现，生产环境没有

检查 draft 是否为 true。生产环境会过滤草稿。内容分离模式还要检查仓库地址、认证信息和构建日志。

### 修改配置后页面没有变化

重启开发服务器。环境变量修改需要重新启动进程，静态部署还需要重新构建。

### 图片显示不出来

文章目录图片使用 ./file.webp。public/ 下的图片使用 /images/file.webp。检查文件名大小写，Linux 部署环境区分大小写。

### 在线编辑器没有某篇文章

编辑器只返回生产环境可见且未加密的文章。草稿和加密文章不会出现在列表中。文章更新后需要重新构建静态站点。

### GitHub 按钮跳到了错误仓库

检查 .env 中的 PUBLIC_GITHUB_REPOSITORY、PUBLIC_GITHUB_BRANCH 和 PUBLIC_GITHUB_CONTENT_PATH，然后重新构建。

### 内容同步失败

执行 pnpm run sync-content，再检查 CONTENT_REPO_URL、仓库权限、分支名称和网络连接。

## 14. 推荐工作流

~~~text
创建分支
  ↓
pnpm dev
  ↓
编写或在线编辑文章
  ↓
pnpm check && pnpm type-check && pnpm build
  ↓
提交代码和文章
  ↓
推送到 GitHub
  ↓
等待部署完成
~~~

文章数量增加后，可以将文章、图片和页面数据迁移到独立内容仓库。代码仓库负责主题和组件，内容仓库负责文章和个人数据，两个仓库分别提交并通过自动触发构建保持同步。

## 15. 相关文档

- docs/CONTENT_AUTHORING.zh.md：完整 Markdown/MDX 语法
- docs/CONTENT_RENDERING.md：渲染管线和 Feed 行为
- docs/CONTENT_SEPARATION.md：内容分离和私有仓库认证
- docs/CONTENT_REPOSITORY.md：独立内容仓库结构
- docs/DEPLOYMENT.md：各个平台的完整部署配置
- docs/AUTO_BUILD_TRIGGER.md：内容仓库更新触发部署

