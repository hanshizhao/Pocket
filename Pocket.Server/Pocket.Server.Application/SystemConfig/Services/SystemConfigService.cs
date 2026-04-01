using Pocket.Server.Application.SystemConfig.Dtos;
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

    public SystemConfigService(
        IRepository<SystemParameterEntity> parameterRepository,
        IRepository<WeighingBinConfigEntity> binRepository)
    {
        _parameterRepository = parameterRepository;
        _binRepository = binRepository;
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
    /// 初始化种子数据（系统参数 + 称量槽配置）
    /// </summary>
    public void SeedDefaults()
    {
        // 初始化系统参数（如果不存在）
        if (!_parameterRepository.AsQueryable().Any())
        {
            _parameterRepository.Insert(new SystemParameterEntity
            {
                Key = "MaxWeighingCapacity",
                Value = "50",
                Description = "最大称量容量(kg)"
            });
        }

        // 初始化称量槽配置（如果不存在）
        if (!_binRepository.AsQueryable().Any())
        {
            var defaultBins = new[]
            {
                new WeighingBinConfigEntity { BinNumber = 1, Name = "助剂1" },
                new WeighingBinConfigEntity { BinNumber = 2, Name = "助剂2" },
                new WeighingBinConfigEntity { BinNumber = 3, Name = "助剂3" },
                new WeighingBinConfigEntity { BinNumber = 4, Name = "助剂4" },
                new WeighingBinConfigEntity { BinNumber = 5, Name = "助剂5" },
                new WeighingBinConfigEntity { BinNumber = 6, Name = "助剂6" }
            };

            foreach (var bin in defaultBins)
                _binRepository.Insert(bin);
        }
    }
}
