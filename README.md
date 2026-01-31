# Forest Focus Native 🌲

Forest Focus 是一款基于 React Native 开发的沉浸式专注应用。通过番茄钟机制，帮助用户保持专注，同时在虚拟森林中种植树木，获得成就感。

## ✨ 核心功能

*   **⏱️ 专注计时器**：自定义专注时长（5-180分钟），支持多种树木种植。
*   **🎵 沉浸环境音**：提供雨声、森林、海浪等 6 种高质量白噪音，支持**离线播放**与后台播放。
*   **🌳 森林地图**：可视化的网格地图，展示您种植的所有树木（包含枯萎的树木）。
*   **🛍️ 商店系统**：使用专注获得的金币解锁更多精美的树种（共 12 种）。
*   **📊 数据统计**：详细的专注时长、成功率、分布图表。
*   **📝 任务清单**：管理待办事项，直接开启专注任务。
*   **🏆 成就系统**：丰富的成就挑战，激励持续专注。

## 🛠️ 技术栈

*   **框架**: React Native (Expo SDK 52)
*   **语言**: TypeScript
*   **样式**: NativeWind (TailwindCSS)
*   **导航**: React Navigation v7
*   **存储**: AsyncStorage
*   **音频**: Expo AV

## 🚀 快速开始

### 1. 环境准备
确保已安装 Node.js 和 npm。推荐安装 `eas-cli` 用于构建。

```bash
npm install -g eas-cli
```

### 2. 安装依赖

```bash
cd forest-focus-native
npm install
```

### 3. 本地运行

```bash
npx expo start
```
使用 Expo Go App 扫描二维码，或使用模拟器运行。

## 📦 构建与发布 (Android)

本项目配置了 EAS Build 用于生成 APK 安装包。

1.  **登录 Expo**:
    ```bash
    eas login
    ```

2.  **构建 APK (Preview)**:
    ```bash
    npx eas build -p android --profile preview
    ```
    构建完成后，控制台并会输出下载链接。

## 📁 目录结构

*   `src/screens`: 页面组件 (Focus, Shop, Stats, etc.)
*   `src/components`: 可复用组件 (AmbientSoundBar, TimerCircle, etc.)
*   `src/services`: API 和数据处理
*   `assets/sounds`: 本地环境音资源 (WAV)

## ⚠️ 注意事项

*   **音频资源**: 项目包含自动生成的本地环境音效（`assets/sounds/*.wav`）。如需更高质量体验，可手动替换同名文件。
*   **离线使用**: 应用核心功能（专注、统计、商店）均支持完全离线使用。

---
© 2026 Forest Focus Team
