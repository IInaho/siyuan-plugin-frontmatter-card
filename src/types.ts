/**
 * Frontmatter数据接口
 * 定义了支持的frontmatter字段及其类型
 */
export interface FrontmatterData {
  /** 标题 */
  title?: string;
  /** 作者（可以是单个作者或作者数组） */
  authors?: string | string[];
  /** 描述 */
  description?: string;
  /** 标签（可以是单个标签或标签数组） */
  tags?: string | string[];
  /** 分类（可以是单个分类或分类数组） */
  categories?: string | string[];
  /** 日期 */
  date?: string;
  /** 其他任意字段 */
  [key: string]: any;
}