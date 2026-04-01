using Microsoft.Extensions.Logging;
using Pocket.Server.Application.SystemConfig.Dtos;
using Pocket.Server.EntityFramework.Core;
using SystemParameterEntity = Pocket.Server.EntityFramework.Core.Entities.SystemParameter;
using WeighingBinConfigEntity = Pocket.Server.EntityFramework.Core.Entities.WeighingBinConfig;

namespace Pocket.Server.Application.SystemConfig.Services;

/// <summary>
/// 系统配置服务实现
/// </summary>
public class SystemConfigService : ISystemConfigService, IScoped
{
    private readonly IRepository<SystemParameterEntity> _parameterRepository;
    private readonly IRepository<WeighingBinConfigEntity> _binRepository;
    private readonly DefaultDbContext _dbContext;
    private readonly ILogger<SystemConfigService> _logger;

    public SystemConfigService(
        IRepository<SystemParameterEntity> parameterRepository,
        IRepository<WeighingBinConfigEntity> binRepository,
        DefaultDbContext dbContext,
        ILogger<SystemConfigService> logger)
    {
        _parameterRepository = parameterRepository;
        _binRepository = binRepository;
        _dbContext = dbContext;
        _logger = logger;
    }

    /// <summary>
    /// 获取全部系统参数
    /// </summary>
    public List<SystemParameterOutput> GetAllParameters()
    {
        return _parameterRepository.AsQueryable(false)
            .OrderBy(p => p.Id)
            .Select(p => new SystemParameterOutput
            {
                Id = p.Id,
                Key = p.Key,
                Value = p.Value,
                Description = p.Description,
                CreatedTime = p.CreatedTime.DateTime
            })
            .ToList();
    }

    /// <summary>
    /// 更新系统参数值
    /// </summary>
    public void UpdateParameter(long id, string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw Oops.Oh("参数值不能为空");

        var parameter = _parameterRepository.AsQueryable().FirstOrDefault(p => p.Id == id);
        if (parameter == null)
            throw Oops.Oh("系统参数不存在");

        parameter.Value = value;
        _parameterRepository.Update(parameter);
    }

    /// <summary>
    /// 获取全部称量槽配置
    /// </summary>
    public List<WeighingBinConfigOutput> GetAllBins()
    {
        return _binRepository.AsQueryable(false)
            .OrderBy(b => b.BinNumber)
            .Select(b => new WeighingBinConfigOutput
            {
                Id = b.Id,
                BinNumber = b.BinNumber,
                Name = b.Name,
                CreatedTime = b.CreatedTime.DateTime
            })
            .ToList();
    }

    /// <summary>
    /// 更新称量槽配置
    /// </summary>
    public void UpdateBin(WeighingBinConfigInput input)
    {
        if (string.IsNullOrWhiteSpace(input.Name))
            throw Oops.Oh("槽名称不能为空");

        var bin = _binRepository.AsQueryable().FirstOrDefault(b => b.Id == input.Id);
        if (bin == null)
            throw Oops.Oh("称量槽配置不存在");

        bin.Name = input.Name;
        _binRepository.Update(bin);
    }

    /// <summary>
    /// 初始化种子数据（系统参数 + 称量槽配置）— 按具体 Key/BinNumber 幂等检查
    /// </summary>
    public void SeedDefaults()
    {
        // 按具体 Key 检查，支持增量种子
        if (!_parameterRepository.AsQueryable().Any(p => p.Key == "MaxWeighingCapacity"))
        {
            _parameterRepository.Insert(new SystemParameterEntity
            {
                Key = "MaxWeighingCapacity",
                Value = "50",
                Description = "最大称量容量(kg)"
            });
            _logger.LogInformation("种子数据：已插入系统参数 MaxWeighingCapacity");
        }

        // 按具体 BinNumber 检查，支持部分恢复
        var existingBins = _binRepository.AsQueryable().Select(b => b.BinNumber).ToHashSet();
        var missingBins = Enumerable.Range(1, 6)
            .Where(n => !existingBins.Contains(n))
            .Select(n => new WeighingBinConfigEntity { BinNumber = n, Name = $"助剂{n}" })
            .ToList();

        if (missingBins.Count > 0)
        {
            foreach (var bin in missingBins)
                _binRepository.Insert(bin);
            _dbContext.SaveChanges();
            _logger.LogInformation("种子数据：已插入 {Count} 个称量槽配置", missingBins.Count);
        }
    }
}
