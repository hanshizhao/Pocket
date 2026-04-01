/**
 * FEAT-018: Offer / OfferItem / OfferComment 实体定义 - 静态验证
 * 验证报价单相关实体、Fluent API 配置、编译通过
 */
import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

test.describe('FEAT-018: Offer / OfferItem / OfferComment 实体定义', () => {
  const projectRoot = path.join(__dirname, '../../');
  const entityPath = 'Pocket.Server/Pocket.Server.EntityFramework.Core/Entities';
  const configPath = 'Pocket.Server/Pocket.Server.EntityFramework.Core/Configs';

  test('1. Offer 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'Offer.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class Offer : BaseEntity');
    expect(content).toContain('string OrderNo');
    expect(content).toContain('string CustomerName');
    expect(content).toContain('string Breadth');
    expect(content).toContain('string LightSource');
    expect(content).toContain('string Remark');
    expect(content).toContain('int Status');
    expect(content).toContain('long? LabPriceUserId');
    expect(content).toContain('string LabPriceUser');
    expect(content).toContain('DateTimeOffset? LabPriceTime');
    expect(content).toContain('long? SalerPriceUserId');
    expect(content).toContain('string SalerPriceUser');
    expect(content).toContain('DateTimeOffset? SalerPriceTime');
    expect(content).toContain('long? TechReviewUserId');
    expect(content).toContain('string TechReviewUser');
    expect(content).toContain('DateTimeOffset? TechReviewTime');
    expect(content).toContain('long? SalerReviewUserId');
    expect(content).toContain('string SalerReviewUser');
    expect(content).toContain('DateTimeOffset? SalerReviewTime');
    expect(content).toContain('long? BossReviewUserId');
    expect(content).toContain('string BossReviewUser');
    expect(content).toContain('DateTimeOffset? BossReviewTime');
    expect(content).toContain('List<OfferItem> Items');
    expect(content).toContain('List<OfferComment> Comments');
    expect(content).toContain('bool IsDeleted');
  });

  test('2. OfferItem 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'OfferItem.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class OfferItem : BaseEntity');
    expect(content).toContain('long OfferId');
    expect(content).toContain('string ColorName');
    expect(content).toContain('string ColorSpec');
    expect(content).toContain('string ColorQuantity');
    expect(content).toContain('string ColorExample');
    expect(content).toContain('decimal? LabPrice');
    expect(content).toContain('decimal? SalerPrice');
    expect(content).toContain('Offer Offer');
  });

  test('3. OfferComment 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'OfferComment.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class OfferComment : BaseEntity');
    expect(content).toContain('long OfferId');
    expect(content).toContain('int Type');
    expect(content).toContain('string Content');
    expect(content).toContain('long? UserId');
    expect(content).toContain('string UserName');
    expect(content).toContain('Offer Offer');
  });

  test('4. OfferConfig — OrderNo 唯一索引 + HasQueryFilter 软删除', async () => {
    const file = path.join(projectRoot, configPath, 'OfferConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('HasIndex(o => o.OrderNo).IsUnique()');
    expect(content).toContain('HasQueryFilter(o => !o.IsDeleted)');
    expect(content).toContain('ToTable("Offer")');
    expect(content).toContain('HasMany(o => o.Items)');
    expect(content).toContain('WithOne(i => i.Offer)');
    expect(content).toContain('HasForeignKey(i => i.OfferId)');
    expect(content).toContain('OnDelete(DeleteBehavior.Cascade)');
    expect(content).toContain('HasMany(o => o.Comments)');
    expect(content).toContain('WithOne(c => c.Offer)');
  });

  test('5. OfferItemConfig — OfferId 索引 + 字段约束', async () => {
    const file = path.join(projectRoot, configPath, 'OfferItemConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('HasIndex(i => i.OfferId)');
    expect(content).toContain('ToTable("OfferItem")');
    expect(content).toContain('HasPrecision(18, 2)');
  });

  test('6. OfferCommentConfig — OfferId 索引 + 字段约束', async () => {
    const file = path.join(projectRoot, configPath, 'OfferCommentConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('HasIndex(c => c.OfferId)');
    expect(content).toContain('ToTable("OfferComment")');
  });

  test('7. 后端项目编译成功', async () => {
    const serverPath = path.join(projectRoot, 'Pocket.Server');
    const result = execSync('dotnet build', {
      cwd: serverPath,
      stdio: 'pipe',
      encoding: 'utf-8'
    });
    expect(result).toContain('已成功生成');
    expect(result).toContain('0 个错误');
  });
});
