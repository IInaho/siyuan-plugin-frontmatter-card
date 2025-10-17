import { Plugin } from 'siyuan';
import { FrontmatterCardRenderer } from './renderer';

export default class FrontmatterCardPlugin extends Plugin {
  private renderer: FrontmatterCardRenderer | null = null;
  
  async onload() {
    this.renderer = new FrontmatterCardRenderer(this);
  }
  
  onLayoutReady(): void {
    if (this.renderer) this.renderer.init();
  }

  onunload(): void {
    if (this.renderer) {
      this.renderer.destroy();
      this.renderer = null;
    }
  }
}
