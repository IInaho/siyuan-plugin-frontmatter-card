import { Plugin, showMessage, Dialog } from 'siyuan';
import type { ICommand } from 'siyuan';
import type { FrontmatterData } from './types';

export class FrontmatterCardRenderer {
  private plugin: Plugin;
  private isEnabled = true;
  private observer: MutationObserver | null = null;
  private styleElement: HTMLStyleElement | null = null;
  private isDestroyed = false; // 添加销毁标志

  constructor(plugin: Plugin) {
    this.plugin = plugin;
  }

  init() {
    this.injectStyles();
    this.processFrontmatterCards();
    this.setupMutationObserver();
    this.addCommands();
  }

  destroy() {
    console.log('[FrontmatterCard] Starting destroy...');
    
    // 1. 立即设置销毁标志和禁用渲染
    this.isDestroyed = true;
    this.isEnabled = false;
    console.log('[FrontmatterCard] Set isDestroyed=true, isEnabled=false');
    
    // 2. 断开观察器，防止清理过程中触发新的渲染
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
      console.log('[FrontmatterCard] MutationObserver disconnected');
    }
    
    // 3. 恢复所有卡片为原始内容
    this.removeAllCards();
    console.log('[FrontmatterCard] All cards removed');
    
    // 4. 移除样式
    this.removeStyles();
    
    // 5. 同时尝试移除可能残留的样式元素（通过 ID）
    const styleElements = document.querySelectorAll('#frontmatter-card-styles');
    styleElements.forEach(el => el.remove());
    console.log(`[FrontmatterCard] Removed ${styleElements.length} style elements`);
    
    console.log('[FrontmatterCard] Destroy completed');
  }

  private addCommands() {
    this.plugin.addCommand({
      langKey: 'toggleCardRender',
      hotkey: '⌘⇧F',
      callback: () => this.toggleCardRendering()
    } as ICommand);
  }

  private toggleCardRendering() {
    this.isEnabled = !this.isEnabled;
    const key = this.isEnabled ? 'cardRenderEnabled' : 'cardRenderDisabled';
    const message = this.plugin?.i18n?.[key] || (this.isEnabled ? '卡片渲染已启用' : '卡片渲染已禁用');
    showMessage(message, 2000);
    this.isEnabled ? this.processFrontmatterCards() : this.removeAllCards();
  }

  private injectStyles() {
    if (this.styleElement) return;

    this.styleElement = document.createElement('style');
    this.styleElement.id = 'frontmatter-card-styles';
    this.styleElement.textContent = `
      .frontmatter-card {
        background: #ffffff;
        border: 1px solid #e1e5e9;
        border-radius: 8px;
        padding: 16px;
        margin: 16px 0;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        transition: all 0.3s ease;
        cursor: pointer;
        position: relative;
      }
      .frontmatter-card:hover {
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
        transform: translateY(-2px);
      }
      .frontmatter-card:hover .frontmatter-edit-btn {
        opacity: 1;
      }
      .frontmatter-edit-btn {
        position: absolute;
        top: 12px;
        right: 12px;
        opacity: 0;
        transition: opacity 0.2s;
        padding: 6px 10px;
        background: rgba(255, 255, 255, 0.9);
        border: 1px solid #ddd;
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
        color: #666;
      }
      .frontmatter-edit-btn:hover {
        background: #fff;
        color: #333;
        border-color: #999;
      }
      .frontmatter-card-header {
        border-bottom: 1px solid #f0f0f0;
        padding-bottom: 12px;
        margin-bottom: 12px;
      }
      .frontmatter-card-title {
        font-size: 18px;
        font-weight: 600;
        color: #1a1a1a;
        margin: 0 0 8px 0;
      }
      .frontmatter-card-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        font-size: 14px;
        color: #666;
      }
      .frontmatter-card-description {
        font-size: 14px;
        color: #333;
        line-height: 1.5;
        margin-bottom: 16px;
      }
      .frontmatter-card-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 8px;
      }
      .frontmatter-card-tag {
        background: #e0e0e0;
        color: #333;
        padding: 4px 8px;
        border-radius: 12px;
        font-size: 12px;
      }
      .frontmatter-card-categories {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .frontmatter-card-category {
        background: #bbdefb;
        color: #0d47a1;
        padding: 4px 8px;
        border-radius: 12px;
        font-size: 12px;
      }
    `;
    document.head.appendChild(this.styleElement);
  }

  private removeStyles() {
    if (this.styleElement) {
      this.styleElement.remove();
      this.styleElement = null;
    }
  }

  private setupMutationObserver() {
    this.observer = new MutationObserver(() => {
      // 检查是否已经销毁
      if (this.isDestroyed || !this.isEnabled || !this.observer) return;
      setTimeout(() => {
        // 在 setTimeout 回调中再次检查
        if (this.isDestroyed || !this.isEnabled) return;
        this.processFrontmatterCards();
      }, 500);
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  private processFrontmatterCards() {
    // 双重检查：确保没有被销毁且处于启用状态
    if (this.isDestroyed || !this.isEnabled) {
      console.log('[FrontmatterCard] processFrontmatterCards blocked: isDestroyed=', this.isDestroyed, 'isEnabled=', this.isEnabled);
      return;
    }

    document.querySelectorAll('.protyle-wysiwyg [data-node-id]').forEach(element => {
      if (this.isDestroyed) return; // 在循环中也检查
      if (element.getAttribute('data-frontmatter-card')) return;
      
      const content = element.textContent || '';
      if (!content.includes('+++')) return;
      
      const data = this.parseFrontmatter(content);
      if (data) this.createCard(element, data, content);
    });
  }

  private parseFrontmatter(content: string): FrontmatterData | null {
    const match = content.match(/\+\+\+([\s\S]*?)\+\+\+/);
    if (!match) return null;

    const data: FrontmatterData = {};
    const lines = match[1].trim().split('\n');
    
    let currentKey = '';
    let arrayItems: string[] = [];
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      
      if (trimmed === ']' && currentKey) {
        data[currentKey] = arrayItems;
        currentKey = '';
        arrayItems = [];
        continue;
      }
      
      if (currentKey) {
        const item = trimmed.replace(/[,\[\]]/g, '').trim();
        if (item) arrayItems.push(item.replace(/^["']|["']$/g, ''));
        continue;
      }
      
      const [key, ...valueParts] = trimmed.split('=');
      if (!key || !valueParts.length) continue;
      
      const cleanKey = key.trim();
      const value = valueParts.join('=').trim();
      
      if (value === '[') {
        currentKey = cleanKey;
        arrayItems = [];
      } else {
        data[cleanKey] = this.parseValue(value);
      }
    }

    return Object.keys(data).length > 0 ? data : null;
  }

  private parseValue(value: string) {
    const trimmed = value.trim();
    
    const isQuoted = (trimmed.startsWith('"') && trimmed.endsWith('"')) || 
                     (trimmed.startsWith("'") && trimmed.endsWith("'"));
    if (isQuoted) return trimmed.slice(1, -1);
    
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      return trimmed.slice(1, -1).split(',').map(item => item.trim().replace(/^["']|[,"']$/g, ''));
    }
    
    return trimmed;
  }

  private createCard(originalElement: Element, data: FrontmatterData, originalContent: string) {
    // 检查是否已销毁
    if (this.isDestroyed || !this.isEnabled) return;
    if (originalElement.getAttribute('data-frontmatter-card')) return;

    const frontmatterMatch = originalContent.match(/\+\+\+([\s\S]*?)\+\+\+/);
    if (frontmatterMatch) {
      originalElement.setAttribute('data-original-frontmatter', frontmatterMatch[0]);
    }
    
    originalElement.setAttribute('data-frontmatter-card', 'true');
    
    const card = document.createElement('div');
    card.className = 'frontmatter-card';
    card.innerHTML = this.generateCardHtml(data);
    
    // 添加编辑按钮事件
    const editBtn = card.querySelector('.frontmatter-edit-btn');
    if (editBtn) {
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.showEditDialog(originalElement as HTMLElement);
      });
    }
    
    originalElement.innerHTML = '';
    originalElement.appendChild(card);
  }

  private generateCardHtml(data: FrontmatterData): string {
    const parts: string[] = [];
    
    // 编辑按钮
    parts.push('<button class="frontmatter-edit-btn">✏️ 编辑</button>');
    
    // 头部
    if (data.title || data.authors || data.date) {
      const headerParts: string[] = [];
      
      if (data.title) {
        headerParts.push(`<h3 class="frontmatter-card-title">${this.escapeHtml(data.title)}</h3>`);
      }
      
      if (data.authors || data.date) {
        const metaItems: string[] = [];
        
        if (data.date) {
          metaItems.push(`<span>📅 ${this.escapeHtml(data.date)}</span>`);
        }
        
        if (data.authors) {
          const authors = Array.isArray(data.authors) ? data.authors.join(', ') : data.authors;
          metaItems.push(`<span>👤 ${this.escapeHtml(authors)}</span>`);
        }
        
        headerParts.push(`<div class="frontmatter-card-meta">${metaItems.join('')}</div>`);
      }
      
      parts.push(`<div class="frontmatter-card-header">${headerParts.join('')}</div>`);
    }
    
    // 描述
    if (data.description) {
      parts.push(`<div class="frontmatter-card-description">${this.escapeHtml(data.description)}</div>`);
    }
    
    // 标签和分类
    if (data.tags?.length || data.categories?.length) {
      const footerParts: string[] = [];
      
      if (data.tags?.length) {
        const tags = Array.isArray(data.tags) ? data.tags : [data.tags];
        footerParts.push(`<div class="frontmatter-card-tags">${tags.map(tag => 
          `<span class="frontmatter-card-tag">${this.escapeHtml(tag)}</span>`
        ).join('')}</div>`);
      }
      
      if (data.categories?.length) {
        const categories = Array.isArray(data.categories) ? data.categories : [data.categories];
        footerParts.push(`<div class="frontmatter-card-categories">${categories.map(cat => 
          `<span class="frontmatter-card-category">${this.escapeHtml(cat)}</span>`
        ).join('')}</div>`);
      }
      
      parts.push(footerParts.join(''));
    }
    
    return parts.join('');
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  private showEditDialog(element: HTMLElement) {
    const originalFrontmatter = element.getAttribute('data-original-frontmatter') || '';
    
    const dialog = new Dialog({
      title: '编辑 Frontmatter',
      content: `
        <div class="b3-dialog__content">
          <textarea 
            id="frontmatter-edit-textarea" 
            style="width: 100%; height: 300px; font-family: Monaco, monospace; padding: 8px; border: 1px solid #ddd; border-radius: 4px;"
            placeholder="在此编辑 frontmatter 文本..."
          >${originalFrontmatter}</textarea>
        </div>
        <div class="b3-dialog__action">
          <button class="b3-button b3-button--cancel">取消</button>
          <div class="fn__space"></div>
          <button class="b3-button b3-button--text">保存</button>
        </div>
      `,
      width: '600px',
    });
    
    const textarea = dialog.element.querySelector('#frontmatter-edit-textarea') as HTMLTextAreaElement;
    const btnsElement = dialog.element.querySelectorAll('.b3-button');
    
    // 取消按钮
    btnsElement[0]?.addEventListener('click', () => dialog.destroy());
    
    // 保存按钮
    btnsElement[1]?.addEventListener('click', () => {
      const newFrontmatterText = textarea.value;
      this.saveFrontmatter(element, newFrontmatterText);
      dialog.destroy();
    });
    
    // 聚焦
    setTimeout(() => textarea?.focus(), 100);
  }

  private saveFrontmatter(element: HTMLElement, newFrontmatterText: string) {
    try {
      const data = this.parseFrontmatter(newFrontmatterText);
      if (!data) {
        showMessage(this.plugin?.i18n?.parseError || '解析frontmatter失败', 3000);
        return;
      }
      
      // 更新属性
      element.setAttribute('data-original-frontmatter', newFrontmatterText);
      
      // 更新卡片HTML
      const card = element.querySelector('.frontmatter-card');
      if (card) {
        card.innerHTML = this.generateCardHtml(data);
        
        // 重新绑定编辑按钮事件
        const editBtn = card.querySelector('.frontmatter-edit-btn');
        if (editBtn) {
          editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.showEditDialog(element);
          });
        }
      }
      
      // 更新思源笔记内容
      const nodeId = element.getAttribute('data-node-id');
      if (nodeId) {
        this.updateSiYuanContent(element, newFrontmatterText);
      }
      
    } catch (error) {
      console.error('Error saving frontmatter:', error);
      showMessage(this.plugin?.i18n?.saveError || '保存失败', 3000);
    }
  }

  private updateSiYuanContent(element: HTMLElement, newFrontmatterText: string) {
    const nodeId = element.getAttribute('data-node-id');
    if (!nodeId) {
      console.error('Cannot find node ID');
      return;
    }
    
    try {
      // 使用思源笔记API更新块内容
      // 注意：这里使用 fetch API 调用思源的内核 API
      fetch('/api/block/updateBlock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: nodeId,
          dataType: 'markdown',
          data: newFrontmatterText
        })
      }).then(response => response.json())
        .then(data => {
          if (data.code === 0) {
            showMessage(this.plugin?.i18n?.saveSuccess || '保存成功', 2000);
          } else {
            console.error('Failed to update block:', data.msg);
            showMessage(this.plugin?.i18n?.saveError || '保存失败', 3000);
          }
        })
        .catch(error => {
          console.error('Error updating SiYuan content:', error);
          showMessage(this.plugin?.i18n?.saveError || '保存失败', 3000);
        });
    } catch (error) {
      console.error('Error updating SiYuan content:', error);
    }
  }

  private removeAllCards() {
    document.querySelectorAll('[data-frontmatter-card]').forEach(element => {
      const originalFrontmatter = element.getAttribute('data-original-frontmatter');
      
      // 移除卡片
      const card = element.querySelector('.frontmatter-card');
      if (card) {
        card.remove();
      }
      
      // 恢复原始内容（使用纯文本节点）
      if (originalFrontmatter) {
        // 清空内容
        element.innerHTML = '';
        // 创建文本节点来恢复原始 Markdown 内容
        const textNode = document.createTextNode(originalFrontmatter);
        element.appendChild(textNode);
      }
      
      // 清理属性
      element.removeAttribute('data-frontmatter-card');
      element.removeAttribute('data-original-frontmatter');
    });
  }
}
