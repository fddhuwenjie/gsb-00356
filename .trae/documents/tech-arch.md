## 1. 架构设计

纯前端单页应用，采用模块化架构，无后端依赖。

```mermaid
graph TD
    A["Vite构建入口"] --> B["React应用主组件"]
    B --> C["Markdown编辑器模块"]
    B --> D["幻灯片渲染引擎"]
    B --> E["主题系统"]
    B --> F["演示模式控制器"]
    B --> G["动画系统"]
    B --> H["导出功能模块"]
    B --> I["实时协作模块"]
    D --> D1["Markdown解析(marked)"]
    D --> D2["代码高亮(Prism.js)"]
    D --> D3["数学公式(KaTeX)"]
    D --> D4["Mermaid图表"]
    D --> D5["Frontmatter解析"]
    E --> E1["5套主题CSS变量"]
    E --> E2["主题切换器"]
    F --> F1["全屏演示"]
    F --> F2["演讲者视图"]
    F --> F3["键盘/触摸控制"]
    G --> G1["页面切换动画"]
    G --> G2["Fragment渐入动画"]
    H --> H1["PDF导出(html2canvas + jspdf)"]
    H --> H2["HTML导出(资源内联)"]
    H --> H3["PNG导出(html2canvas)"]
    I --> I1["localStorage模拟WebSocket"]
    I --> I2["分享链接生成"]
```

## 2. 技术描述

- **前端框架**: React@18 + TypeScript
- **构建工具**: Vite@5 (端口: 3356)
- **样式方案**: TailwindCSS@3 + CSS变量 (主题系统)
- **Markdown解析**: marked@12 + 自定义扩展
- **代码高亮**: prismjs@1.29
- **数学公式**: katex@0.16
- **图表**: mermaid@10
- **导出功能**: html2canvas@1.4 + jspdf@2.5
- **状态管理**: React useState/useReducer + Context
- **路由**: react-router-dom@6 (演示/演讲者/观众视图)

## 3. 目录结构

```
src/
├── components/
│   ├── Editor/              # Markdown编辑器组件
│   │   └── MarkdownEditor.tsx
│   ├── Preview/             # 预览区域组件
│   │   ├── SlidePreview.tsx
│   │   └── SlideRenderer.tsx
│   ├── Presentation/        # 演示模式组件
│   │   ├── FullscreenPresentation.tsx
│   │   └── SpeakerView.tsx
│   ├── Toolbar/             # 工具栏组件
│   │   └── AppToolbar.tsx
│   └── Export/              # 导出组件
│       └── ExportDialog.tsx
├── hooks/                   # 自定义Hooks
│   ├── useMarkdownParser.ts
│   ├── usePresentation.ts
│   ├── useTheme.ts
│   ├── useKeyboard.ts
│   └── useTouchGesture.ts
├── themes/                  # 主题定义
│   ├── index.ts
│   ├── business-blue.css
│   ├── academic-white.css
│   ├── dark-neon.css
│   ├── gradient.css
│   └── minimal.css
├── utils/                   # 工具函数
│   ├── markdownParser.ts
│   ├── frontmatter.ts
│   ├── exportPdf.ts
│   ├── exportHtml.ts
│   ├── exportPng.ts
│   └── collaboration.ts
├── types/                   # TypeScript类型定义
│   └── index.ts
├── data/                    # 示例数据
│   └── sampleSlides.md
├── App.tsx
├── main.tsx
└── index.css
```

## 4. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 编辑页面（默认） |
| `/present` | 全屏演示模式 |
| `/speaker` | 演讲者视图 |
| `/watch/:sessionId` | 观众实时同步视图 |

## 5. 核心数据类型

```typescript
interface Slide {
  id: number;
  content: string;
  notes: string;
  fragments: Fragment[];
}

interface Fragment {
  id: number;
  content: string;
  visible: boolean;
}

interface Theme {
  id: string;
  name: string;
  cssVars: Record<string, string>;
}

interface PresentationConfig {
  theme: string;
  transition: 'fade' | 'slide' | 'zoom';
  aspectRatio: '16:9' | '4:3';
}

interface PresentationState {
  currentSlide: number;
  totalSlides: number;
  currentFragment: number;
  isFullscreen: boolean;
  isSpeakerView: boolean;
}
```

## 6. 关键技术点

### 6.1 Markdown解析流程
1. 解析frontmatter获取全局配置
2. 按`---`分割为多页幻灯片
3. 每页提取演讲备注(`<!-- note: -->`)
4. 标记fragment元素(`<!--fragment-->`)
5. marked解析Markdown为HTML
6. 应用Prism/KaTeX/Mermaid渲染

### 6.2 主题系统实现
- 使用CSS变量定义每套主题的配色、字体、间距
- 通过切换data-theme属性激活不同主题
- 支持在frontmatter中指定`theme: business-blue`

### 6.3 动画系统
- 页面切换：CSS transition配合transform/opacity
- Fragment动画：visibility + opacity过渡，按顺序触发
- 可配置动画类型：fade(淡入)、slide(滑动)、zoom(缩放)

### 6.4 实时协作
- 使用localStorage的storage事件模拟WebSocket
- 演讲者写入当前页码到localStorage
- 观众监听storage事件同步页码
- 分享链接包含sessionId

### 6.5 导出实现
- **PDF**: html2canvas逐页截图 → jspdf组合为A4/16:9 PDF
- **HTML**: 内联所有CSS/JS/图片资源，生成单文件HTML
- **PNG**: html2canvas逐页截图，打包下载
