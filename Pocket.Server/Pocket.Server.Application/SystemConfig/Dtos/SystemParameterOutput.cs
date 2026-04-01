namespace Pocket.Server.Application.SystemConfig.Dtos;

/// <summary>
/// 系统参数输出
/// </summary>
public class SystemParameterOutput
{
    /// <summary>
    /// 参数 ID
    /// </summary>
    public long Id { get; set; }

    /// <summary>
    /// 参数键
    /// </summary>
    public string Key { get; set; }

    /// <summary>
    /// 参数值
    /// </summary>
    public string Value { get; set; }

    /// <summary>
    /// 参数描述
    /// </summary>
    public string Description { get; set; }

    /// <summary>
    /// 创建时间
    /// </summary>
    public DateTime CreatedTime { get; set; }
}
