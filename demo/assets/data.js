/* ==========================================================================
   示例数据 v0.2（项目 → 任务 + 每日计划）
   - 项目（Project）：一个项目下拆多个行动项（Task）
   - 独立任务：挂在内置空项目 inbox 下，管理方式与项目任务一致
   - 责任（monkey）：mine 我负责 / assist 协助他人 / assist_blocked 协助但卡点在我
   所有日期按打开 Demo 的“今天”动态生成。
   ========================================================================== */
(function () {
  'use strict';

  function pad(n) { return String(n).padStart(2, '0'); }
  function fmt(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function off(n) {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + n);
    return fmt(d);
  }
  function stamp(n, hhmm) { return off(n) + ' ' + (hhmm || '10:00'); }

  function buildSeed() {
    var projects = [
      {
        id: 'inbox', inbox: true, short: '独立任务',
        title: '独立任务（空项目）',
        notes: '不需要单独立项的简单任务都放这里。它们和项目下的行动项一样，可以排进今日计划、记录状态与耗时。',
        status: 'doing', createdAt: off(-180), plannedStart: '', plannedEnd: ''
      },
      {
        id: 'p1', short: 'PKS 替换',
        title: '过保信创替换｜Argus 深圳 PKS 集群替换',
        notes: '进展：\n· 12.11 PKS 集群搭建完成，节点巡检通过\n· 12.12 推动邓纪涛完成集群交付\n下一步：\n· 申请 AlphaOps 平台权限\n· 迁移一个 InfluxDB 副本，观察负载',
        status: 'doing', createdAt: off(-125), plannedStart: off(-120), plannedEnd: off(198)
      },
      {
        id: 'p2', short: '故障洞察稳定性',
        title: '决策树、故障洞察相关服务生产稳定性保障',
        notes: '进展：故障洞察规则回归完成，误报率 6.8% → 3.2%\n下一步：决策树兜底分支压测，补监控看板',
        status: 'doing', createdAt: off(-14), plannedStart: off(-14), plannedEnd: off(14)
      },
      {
        id: 'p3', short: 'ES 索引清理',
        title: 'ES 集群索引过期数据清理',
        notes: '进展：异常主机 CNZ049860 已定位\n下一步：推动清理 PR 评审合入，安排执行窗口',
        status: 'followup', createdAt: off(-46), plannedStart: off(-30), plannedEnd: off(9)
      },
      {
        id: 'p4', short: '告警融合试点',
        title: '告警融合工具团队试点',
        notes: '进展：重庆 KAFKA 集群预演通过\n下一步：收敛告警规则模板，收集试点团队反馈',
        status: 'blocked', createdAt: off(-20), plannedStart: off(-20), plannedEnd: off(5)
      },
      {
        id: 'p5', short: 'Prometheus 采集',
        title: 'Prometheus 采集问题收集、处理，方案检视优化',
        notes: '进展：采集缺失主机清单收敛到 12 台\n下一步：输出统一采集规范 v1，灰度验证',
        status: 'doing', createdAt: off(-65), plannedStart: off(-60), plannedEnd: off(21)
      },
      {
        id: 'p6', short: '寿险稳定专项',
        title: '寿险稳定提升专项进展',
        notes: '进展：专项周报已发出\n下一步：跟进 3 项遗留风险项，准备复盘会材料',
        status: 'doing', createdAt: off(-100), plannedStart: off(-100), plannedEnd: off(7)
      },
      {
        id: 'p7', short: 'SmartX 迁移',
        title: 'VMware 虚拟机迁移到国产超融合 SmartX 平台',
        notes: '进展：SZB 4 台已迁移完成，CQA 清单已确认\n下一步：等机房窗口，验证 SZB 业务连通性',
        status: 'blocked', createdAt: off(-70), plannedStart: off(-65), plannedEnd: off(60)
      },
      {
        id: 'p8', short: '技改预算',
        title: '年度技改预算材料',
        notes: '进展：材料框架已搭好\n下一步：补充 3 个项目的投入产出测算，整理评审材料',
        status: 'todo', createdAt: off(-12), plannedStart: off(-10), plannedEnd: off(40)
      }
    ];

    function task(o) {
      return {
        id: o.id, projectId: o.projectId, title: o.title, notes: o.notes || '',
        importance: o.importance || 'normal', urgency: o.urgency || 'normal',
        priority: o.priority || 3, status: o.status || 'todo',
        monkey: o.monkey || 'mine',
        createdAt: o.createdAt || off(0), plannedStart: o.plannedStart || '', plannedEnd: o.plannedEnd || '',
        actualStart: o.actualStart || null, actualEnd: o.actualEnd || null,
        totalMinutes: o.totalMinutes || 0
      };
    }

    var tasks = [
      /* ---- p1 PKS 替换 ---- */
      task({
        id: 'p1-1', projectId: 'p1', title: 'PKS 集群搭建与节点巡检',
        notes: '进展：12.11 集群搭建完成，节点巡检通过\n下一步：无',
        importance: 'important', urgency: 'urgent', priority: 1, status: 'done', monkey: 'mine',
        createdAt: off(-120), plannedStart: off(-120), plannedEnd: off(-110),
        actualStart: stamp(-118, '09:30'), actualEnd: stamp(-110, '17:20'), totalMinutes: 180
      }),
      task({
        id: 'p1-2', projectId: 'p1', title: '推动集群交付（对接邓纪涛）',
        notes: '进展：12.12 完成集群交付\n下一步：确认交付单签字，同步给应用团队',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'doing', monkey: 'mine',
        createdAt: off(-40), plannedStart: off(-12), plannedEnd: off(-2),
        actualStart: stamp(0, '09:30'), actualEnd: null, totalMinutes: 60
      }),
      task({
        id: 'p1-3', projectId: 'p1', title: '申请 AlphaOps 平台权限',
        notes: '进展：待提交权限申请\n下一步：找平台组开通集群查看权限',
        importance: 'important', urgency: 'normal', priority: 2, status: 'todo', monkey: 'mine',
        createdAt: off(-10), plannedStart: off(-2), plannedEnd: off(3)
      }),
      task({
        id: 'p1-4', projectId: 'p1', title: '迁移一个 InfluxDB 副本并观察负载',
        notes: '下一步：选择低峰窗口迁移副本，观察 24 小时',
        importance: 'important', urgency: 'normal', priority: 2, status: 'todo', monkey: 'mine',
        createdAt: off(-8), plannedStart: off(1), plannedEnd: off(7)
      }),
      task({
        id: 'p1-5', projectId: 'p1', title: '迁移后业务连通性验证',
        notes: '下一步：与应用团队确认验证清单',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'todo', monkey: 'mine',
        createdAt: off(-6), plannedStart: off(3), plannedEnd: off(5)
      }),
      task({
        id: 'p1-6', projectId: 'p1', title: '更新迁移实施记录',
        notes: '下一步：补充本次迁移的变更记录',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'todo', monkey: 'mine',
        createdAt: off(-5), plannedEnd: off(15)
      }),

      /* ---- p2 故障洞察稳定性 ---- */
      task({
        id: 'p2-1', projectId: 'p2', title: '故障洞察规则回归',
        notes: '进展：完成 3 类场景回归，误报率 6.8% → 3.2%',
        importance: 'important', urgency: 'urgent', priority: 1, status: 'done', monkey: 'mine',
        createdAt: off(-14), actualStart: stamp(-10, '10:00'), actualEnd: stamp(-5, '16:30'), totalMinutes: 140
      }),
      task({
        id: 'p2-2', projectId: 'p2', title: '决策树兜底分支压测',
        notes: '进展：压测脚本已就绪\n下一步：低峰窗口执行压测并记录耗时',
        importance: 'important', urgency: 'urgent', priority: 1, status: 'doing', monkey: 'mine',
        createdAt: off(-7), plannedStart: off(-3), plannedEnd: off(2),
        actualStart: stamp(-3, '14:10'), actualEnd: null, totalMinutes: 40
      }),
      task({
        id: 'p2-3', projectId: 'p2', title: '误报率指标看板',
        notes: '进展：等待数据平台提供指标口径\n下一步：确认口径后配置看板',
        importance: 'important', urgency: 'normal', priority: 2, status: 'followup', monkey: 'assist',
        createdAt: off(-6), plannedEnd: off(8), totalMinutes: 30
      }),
      task({
        id: 'p2-4', projectId: 'p2', title: '完善故障洞察处理规范',
        notes: '下一步：补充升级路径与值班处理动作',
        importance: 'important', urgency: 'normal', priority: 2, status: 'todo', monkey: 'mine',
        createdAt: off(-4), plannedEnd: off(12)
      }),

      /* ---- p3 ES 索引清理 ---- */
      task({
        id: 'p3-1', projectId: 'p3', title: '异常主机 CNZ049860 定位',
        notes: '进展：确认为主机 ping 指标缺失，非集群问题',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'done', monkey: 'mine',
        createdAt: off(-30), actualStart: stamp(-12, '09:00'), actualEnd: stamp(-9, '11:30'), totalMinutes: 50
      }),
      task({
        id: 'p3-2', projectId: 'p3', title: '提交 ES 清理 PR 并推动评审',
        notes: '进展：PR002025102515935 已提交\n下一步：推动评审合入，准备执行窗口',
        importance: 'important', urgency: 'normal', priority: 2, status: 'followup', monkey: 'mine',
        createdAt: off(-20), plannedEnd: off(9), totalMinutes: 30
      }),
      task({
        id: 'p3-3', projectId: 'p3', title: '清理脚本执行与验证',
        notes: '下一步：PR 合入后按窗口执行，抽查索引',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'todo', monkey: 'mine',
        createdAt: off(-12), plannedStart: off(10), plannedEnd: off(20)
      }),
      task({
        id: 'p3-4', projectId: 'p3', title: '索引生命周期策略复查',
        notes: '下一步：确认 ILM 策略与保留周期一致',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'todo', monkey: 'mine',
        createdAt: off(-11)
      }),

      /* ---- p4 告警融合试点 ---- */
      task({
        id: 'p4-1', projectId: 'p4', title: '重庆 KAFKA 集群预演',
        notes: '进展：预演通过，告警收敛效果符合预期',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'done', monkey: 'mine',
        createdAt: off(-18), actualStart: stamp(-5, '10:00'), actualEnd: stamp(-3, '15:00'), totalMinutes: 90
      }),
      task({
        id: 'p4-2', projectId: 'p4', title: '告警规则模板收敛',
        notes: '进展：整理 12 条通用模板\n下一步：与试点团队确认模板命名规范',
        importance: 'important', urgency: 'normal', priority: 2, status: 'doing', monkey: 'mine',
        createdAt: off(-15), plannedStart: off(-6), plannedEnd: off(3), actualStart: stamp(-6, '14:00'), totalMinutes: 30
      }),
      task({
        id: 'p4-3', projectId: 'p4', title: '收集试点团队反馈',
        notes: '进展：已发出反馈问卷，等待 3 个团队回复',
        importance: 'important', urgency: 'normal', priority: 2, status: 'followup', monkey: 'assist',
        createdAt: off(-14), plannedEnd: off(4), totalMinutes: 20
      }),
      task({
        id: 'p4-4', projectId: 'p4', title: '输出试点总结',
        notes: '下一步：反馈收集完成后输出总结与后续计划',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'todo', monkey: 'mine',
        createdAt: off(-13), plannedEnd: off(10)
      }),

      /* ---- p5 Prometheus 采集 ---- */
      task({
        id: 'p5-1', projectId: 'p5', title: '采集缺失主机梳理',
        notes: '进展：缺失清单从 37 台收敛到 12 台',
        importance: 'important', urgency: 'normal', priority: 2, status: 'done', monkey: 'mine',
        createdAt: off(-40), actualStart: stamp(-8, '09:30'), actualEnd: stamp(-5, '10:30'), totalMinutes: 40
      }),
      task({
        id: 'p5-2', projectId: 'p5', title: '输出采集规范 v1',
        notes: '进展：规范初稿完成\n下一步：补充 exporter 版本要求，发评审',
        importance: 'important', urgency: 'normal', priority: 2, status: 'doing', monkey: 'mine',
        createdAt: off(-30), plannedStart: off(-8), plannedEnd: off(6), actualStart: stamp(-2, '10:00'), totalMinutes: 20
      }),
      task({
        id: 'p5-3', projectId: 'p5', title: '规范灰度与验证',
        notes: '下一步：选 5 台主机按规范整改并验证',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'todo', monkey: 'mine',
        createdAt: off(-20), plannedEnd: off(15)
      }),
      task({
        id: 'p5-4', projectId: 'p5', title: '采集异常告警接入',
        notes: '下一步：将采集断流告警接入值班群',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'todo', monkey: 'mine',
        createdAt: off(-15), plannedEnd: off(20)
      }),

      /* ---- p6 寿险稳定专项 ---- */
      task({
        id: 'p6-1', projectId: 'p6', title: '专项周报输出',
        notes: '进展：本周周报已发出',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'done', monkey: 'mine',
        createdAt: off(-30), actualStart: stamp(-10, '09:00'), actualEnd: stamp(-10, '15:00'), totalMinutes: 60
      }),
      task({
        id: 'p6-2', projectId: 'p6', title: '3 项遗留风险跟进',
        notes: '进展：已与 2 个团队对齐，剩余 1 项待回复\n下一步：周五前收口',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'doing', monkey: 'mine',
        createdAt: off(-20), plannedStart: off(-7), plannedEnd: off(3), actualStart: stamp(-7, '11:00'), totalMinutes: 30
      }),
      task({
        id: 'p6-3', projectId: 'p6', title: '专项复盘会材料',
        notes: '下一步：汇总风险项进展与下阶段计划',
        importance: 'important', urgency: 'normal', priority: 2, status: 'todo', monkey: 'mine',
        createdAt: off(-8), plannedStart: off(2), plannedEnd: off(6)
      }),
      task({
        id: 'p6-4', projectId: 'p6', title: '风险项整改验收',
        notes: '下一步：按整改计划逐项验收',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'todo', monkey: 'mine',
        createdAt: off(-7), plannedEnd: off(14)
      }),

      /* ---- p7 SmartX 迁移 ---- */
      task({
        id: 'p7-1', projectId: 'p7', title: 'CQA 迁移清单确认',
        notes: '进展：8 台迁移清单已确认\n下一步：等待机房窗口',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'blocked', monkey: 'mine',
        createdAt: off(-60), plannedEnd: off(25), actualStart: stamp(-25, '11:00'), totalMinutes: 15
      }),
      task({
        id: 'p7-2', projectId: 'p7', title: 'CQA 机房窗口协调',
        notes: '进展：已同步机房排期，等待回复\n下一步：确认窗口后通知应用团队',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'blocked', monkey: 'assist',
        createdAt: off(-55), plannedEnd: off(20)
      }),
      task({
        id: 'p7-3', projectId: 'p7', title: 'SZB 4 台虚拟机迁移',
        notes: '进展：4 台已迁移完成',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'done', monkey: 'mine',
        createdAt: off(-50), actualStart: stamp(-6, '09:00'), actualEnd: stamp(-4, '17:00'), totalMinutes: 60
      }),
      task({
        id: 'p7-4', projectId: 'p7', title: 'SZB 业务连通性验证',
        notes: '进展：已完成 2 台验证\n下一步：验证剩余 2 台并补充记录',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'doing', monkey: 'mine',
        createdAt: off(-4), actualStart: stamp(-1, '10:20'), totalMinutes: 20
      }),

      /* ---- p8 技改预算 ---- */
      task({
        id: 'p8-1', projectId: 'p8', title: '预算材料框架搭建',
        notes: '进展：框架完成',
        importance: 'important', urgency: 'normal', priority: 2, status: 'done', monkey: 'mine',
        createdAt: off(-10), actualStart: stamp(-8, '09:00'), actualEnd: stamp(-7, '11:00'), totalMinutes: 30
      }),
      task({
        id: 'p8-2', projectId: 'p8', title: '项目投入产出测算',
        notes: '下一步：补充 3 个项目的测算数据',
        importance: 'important', urgency: 'normal', priority: 2, status: 'doing', monkey: 'mine',
        createdAt: off(-9), plannedStart: off(-5), plannedEnd: off(20), actualStart: stamp(-5, '14:00'), totalMinutes: 10
      }),
      task({
        id: 'p8-3', projectId: 'p8', title: '预算评审材料整理',
        notes: '下一步：按评审模板整理',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'todo', monkey: 'mine',
        createdAt: off(-8), plannedEnd: off(30)
      }),

      /* ---- inbox 独立任务 ---- */
      task({
        id: 'i1', projectId: 'inbox', title: '每日检查 CAS 分析运行情况',
        notes: '检查项：各领域分析成功率、告警量、并发受限、执行耗时\n进展：12.13 成功率 99.2%，并发受限 2 次\n下一步：跟踪并发受限原因',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'followup', monkey: 'mine',
        createdAt: off(-30), actualStart: stamp(-30, '09:10'), totalMinutes: 260
      }),
      task({
        id: 'i2', projectId: 'inbox', title: 'Argus 数据库脚本更新（REQ202612111604672）',
        notes: '进展：变更单已审批\n下一步：今天窗口执行脚本并验证',
        importance: 'important', urgency: 'urgent', priority: 1, status: 'blocked', monkey: 'mine',
        createdAt: off(-3), plannedEnd: off(0), actualStart: stamp(0, '09:20'), totalMinutes: 45
      }),
      task({
        id: 'i3', projectId: 'inbox', title: '周三提供根因准确率打分 SKILL',
        notes: '进展：评分口径已对齐 3 类场景\n下一步：完成 SKILL 初版并提交评审',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'todo', monkey: 'mine',
        createdAt: off(-5), plannedEnd: off(2)
      }),
      task({
        id: 'i4', projectId: 'inbox', title: 'BIA 指标补全和校准',
        notes: '进展：补齐 12 个二级指标\n下一步：与数据平台确认口径',
        importance: 'normal', urgency: 'normal', priority: 2, status: 'todo', monkey: 'mine',
        createdAt: off(-40), plannedEnd: off(10)
      }),
      task({
        id: 'i5', projectId: 'inbox', title: 'PKS 集群内 DNS 解析报错（INC2026121549031）',
        notes: '进展：已提供临时 hosts 方案\n下一步：等网络组定位根因',
        importance: 'normal', urgency: 'urgent', priority: 2, status: 'doing', monkey: 'assist',
        createdAt: off(-2), plannedEnd: off(1), actualStart: stamp(-1, '15:20'), totalMinutes: 55
      }),
      task({
        id: 'i6', projectId: 'inbox', title: '临时：MINMAX 跑批任务堆积原因排查',
        notes: '进展：堆积为上游重跑导致，已清理\n下一步：与上游确认重跑策略',
        importance: 'important', urgency: 'urgent', priority: 1, status: 'done', monkey: 'mine',
        createdAt: off(0), actualStart: stamp(0, '10:40'), actualEnd: stamp(0, '11:45'), totalMinutes: 65
      }),
      task({
        id: 'i7', projectId: 'inbox', title: '临时：Argus 告警规则误报确认',
        notes: '进展：确认为阈值配置过严\n下一步：等待监控组调整阈值后复核',
        importance: 'important', urgency: 'normal', priority: 2, status: 'blocked', monkey: 'assist',
        createdAt: off(0), actualStart: stamp(0, '11:30'), totalMinutes: 15
      }),
      task({
        id: 'i8', projectId: 'inbox', title: '资源组合规治理通知转发（科技&集团本部）',
        notes: '进展：已转发至各团队接口人\n下一步：收集反馈',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'todo', monkey: 'mine',
        createdAt: off(-4)
      }),
      task({
        id: 'i9', projectId: 'inbox', title: '业务连续性自评估进展通知（2026 年）',
        notes: '进展：待阅读并确认自评估范围\n下一步：回复邮件',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'todo', monkey: 'mine',
        createdAt: off(-4)
      }),
      task({
        id: 'i10', projectId: 'inbox', title: '安全扫描整改说明回复',
        notes: '进展：已回复并关闭 3 项问题',
        importance: 'normal', urgency: 'urgent', priority: 2, status: 'done', monkey: 'mine',
        createdAt: off(-8), actualStart: stamp(-2, '10:00'), actualEnd: stamp(-1, '11:10'), totalMinutes: 40
      }),
      task({
        id: 'i11', projectId: 'inbox', title: '更新值班手册',
        notes: '进展：已更新应急联系人章节',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'done', monkey: 'mine',
        createdAt: off(-7), actualStart: stamp(-3, '14:00'), actualEnd: stamp(-2, '15:20'), totalMinutes: 35
      }),
      task({
        id: 'i12', projectId: 'inbox', title: '巡检脚本优化',
        notes: '进展：已合并到巡检平台',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'done', monkey: 'mine',
        createdAt: off(-10), actualStart: stamp(-7, '13:30'), actualEnd: stamp(-6, '15:00'), totalMinutes: 55
      }),
      task({
        id: 'i13', projectId: 'inbox', title: '日志平台容量评估',
        notes: '进展：待补充近 6 个月存储增长曲线',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'todo', monkey: 'mine',
        createdAt: off(-15), plannedEnd: off(25)
      }),
      task({
        id: 'i14', projectId: 'inbox', title: '季度容量评估报告',
        notes: '进展：报告已提交',
        importance: 'important', urgency: 'normal', priority: 2, status: 'done', monkey: 'mine',
        createdAt: off(-9), actualStart: stamp(-3, '09:30'), actualEnd: stamp(-1, '17:20'), totalMinutes: 90
      }),
      task({
        id: 'i15', projectId: 'inbox', title: '线上问题复盘（支付超时告警）',
        notes: '进展：复盘纪要已发出',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'done', monkey: 'mine',
        createdAt: off(-6), actualStart: stamp(-4, '09:00'), actualEnd: stamp(-3, '16:00'), totalMinutes: 75
      }),
      task({
        id: 'i16', projectId: 'inbox', title: '提交网络变更申请',
        notes: '进展：申请已提交待审批',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'done', monkey: 'mine',
        createdAt: off(-8), actualStart: stamp(-6, '10:00'), actualEnd: stamp(-5, '10:30'), totalMinutes: 20
      }),
      task({
        id: 'i17', projectId: 'inbox', title: '出保前变更记录整理',
        notes: '进展：已按设备维度导出变更清单\n下一步：归档到共享盘',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'done', monkey: 'mine',
        createdAt: off(-20), actualStart: stamp(-9, '10:00'), actualEnd: stamp(-4, '17:10'), totalMinutes: 70
      }),
      task({
        id: 'i18', projectId: 'inbox', title: '完成 DATA 覆盖报表',
        notes: '进展：报表已通过业务方确认',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'done', monkey: 'mine',
        createdAt: off(-45), actualStart: stamp(-12, '09:00'), actualEnd: stamp(-8, '16:40'), totalMinutes: 100
      }),
      task({
        id: 'i19', projectId: 'inbox', title: '备份恢复演练材料归档',
        notes: '关闭原因：演练计划取消，材料并入年度专项',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'closed', monkey: 'mine',
        createdAt: off(-55), actualStart: stamp(-30, '11:00'), actualEnd: stamp(-20, '15:00'), totalMinutes: 50
      }),
      task({
        id: 'i20', projectId: 'inbox', title: '团队周报模板整理',
        notes: '进展：模板已发布',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'done', monkey: 'mine',
        createdAt: off(-11), actualStart: stamp(-8, '16:00'), actualEnd: stamp(-7, '17:00'), totalMinutes: 25
      }),
      task({
        id: 'i21', projectId: 'inbox', title: '协助安全组完成 PKS 基线核查材料',
        notes: '进展：安全组需要集群基线截图与配置清单\n卡点：材料需要我这边补充，注意别把别人的猴子背到自己身上',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'blocked', monkey: 'assist_blocked',
        createdAt: off(-1), plannedEnd: off(3)
      })
    ];

    function item(taskId, source, minutes, addedAt) {
      return { taskId: taskId, source: source, minutes: minutes, addedAt: addedAt };
    }

    var days = {};
    days[off(0)] = {
      planningClosedAt: stamp(0, '09:40'),
      items: [
        item('i1', 'pool_planned', 25, stamp(0, '09:05')),
        item('i2', 'pool_planned', 45, stamp(0, '09:20')),
        item('i3', 'pool_planned', 0, stamp(0, '09:22')),
        item('p1-2', 'pool_planned', 30, stamp(0, '09:30')),
        item('i9', 'pool_planned', 0, stamp(0, '09:35')),
        item('i6', 'adhoc', 65, stamp(0, '10:40')),
        item('i7', 'adhoc', 15, stamp(0, '11:30')),
        item('p3-2', 'pool_unplanned', 20, stamp(0, '13:40'))
      ]
    };
    days[off(-1)] = {
      planningClosedAt: stamp(-1, '09:45'),
      items: [
        item('i1', 'pool_planned', 35, stamp(-1, '09:10')),
        item('p7-4', 'pool_planned', 60, stamp(-1, '09:40')),
        item('p3-1', 'pool_planned', 25, stamp(-1, '14:00')),
        { taskId: 'i4', source: 'pool_planned', minutes: 0, addedAt: stamp(-1, '15:00'), removed: true, removedAt: stamp(-1, '18:10'), disposition: 'returned' },
        item('i10', 'pool_planned', 40, stamp(-1, '10:00'))
      ]
    };
    days[off(-2)] = {
      items: [
        item('p5-2', 'pool_planned', 40, stamp(-2, '09:30')),
        item('i12', 'pool_planned', 20, stamp(-2, '13:40')),
        item('i11', 'pool_planned', 35, stamp(-2, '15:00'))
      ]
    };
    days[off(-3)] = {
      items: [
        item('p2-2', 'pool_planned', 50, stamp(-3, '10:00')),
        item('i15', 'pool_planned', 75, stamp(-3, '11:00')),
        item('p4-1', 'pool_planned', 60, stamp(-3, '14:00'))
      ]
    };
    days[off(-4)] = {
      items: [
        item('i17', 'pool_planned', 30, stamp(-4, '10:20')),
        item('p7-4', 'pool_planned', 20, stamp(-4, '14:00'))
      ]
    };
    days[off(-5)] = {
      items: [
        item('p5-1', 'pool_planned', 40, stamp(-5, '09:30')),
        item('i16', 'pool_planned', 20, stamp(-5, '16:00'))
      ]
    };
    days[off(-6)] = {
      items: [
        item('i12', 'pool_planned', 55, stamp(-6, '13:30')),
        item('i5', 'adhoc', 30, stamp(-6, '17:00'))
      ]
    };
    days[off(-7)] = {
      items: [
        item('i20', 'pool_planned', 25, stamp(-7, '16:30')),
        item('p2-1', 'pool_planned', 0, stamp(-7, '10:00'))
      ]
    };
    days[off(-8)] = {
      items: [
        item('i18', 'pool_planned', 100, stamp(-8, '09:00'))
      ]
    };

    return {
      version: 2,
      inboxItems: [
        { id: 'inbox-1', title: '回复财务关于 Q4 云资源分摊的邮件', notes: '来自 12/15 08:30 邮件，需要确认 3 个项目的分摊口径', createdAt: stamp(0, '08:35') },
        { id: 'inbox-2', title: '了解日志平台新版本升级窗口', notes: 'IM 里提到下周升级，待确认具体窗口', createdAt: stamp(0, '09:05') },
        { id: 'inbox-3', title: '整理 PKS 迁移后的资产台账', notes: '迁移完成后需要更新 CMDB', createdAt: stamp(-1, '17:40') },
        { id: 'inbox-4', title: '确认下周值班表调整', notes: '同事在群里提出换班', createdAt: stamp(-2, '11:20') }
      ],
      settings: {
        quick: { projectId: 'inbox', importance: 'normal', urgency: 'normal', priority: 3, monkey: 'mine' }
      },
      projects: projects,
      tasks: tasks,
      days: days
    };
  }

  window.GTD_SEED = { build: buildSeed };
})();
