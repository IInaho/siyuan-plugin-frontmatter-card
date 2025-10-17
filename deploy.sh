#!/bin/bash

# 思源笔记插件自动构建和部署脚本

# 插件名称（从 plugin.json 读取）
PLUGIN_NAME="siyuan-plugin-frontmatter-card"

# 思源笔记插件目录
SIYUAN_PLUGIN_DIR="/Users/inaho/SiYuan/data/plugins/$PLUGIN_NAME"

echo "🔨 开始构建插件..."
npm run build

if [ $? -eq 0 ]; then
  echo "✅ 构建成功！"
  
  echo "📦 正在部署到思源笔记插件目录..."
  cp -r dist/* "$SIYUAN_PLUGIN_DIR/"
  
  if [ $? -eq 0 ]; then
    echo "✅ 部署成功！"
    echo "📍 插件位置: $SIYUAN_PLUGIN_DIR"
    echo ""
    echo "💡 下一步："
    echo "   1. 在思源笔记中重新加载插件（设置 -> 集市 -> 已下载 -> 禁用后重新启用）"
    echo "   2. 或者重启思源笔记"
  else
    echo "❌ 部署失败！请检查思源笔记插件目录是否存在。"
    exit 1
  fi
else
  echo "❌ 构建失败！请检查代码错误。"
  exit 1
fi
