/* ==========================================================================
   示例数据（工作池 + 每日计划）
   所有日期按打开 Demo 的“今天”动态生成，保证演示始终贴近当前时间。
   数据仅用于交互原型，不代表真实项目内容。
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
    var tasks = [
      {
        id: 't1', title: '过保信创替换｜Argus 深圳 PKS 集群替换',
        notes: '进展：\n· 11.5 PKS 集群搭建完成\n· 11.6 推动邓纪涛完成集群交付\n下一步：\n· 11.7 AlphaOps 平台权限申请\n· 11.7 迁移一个 InfluxDB 副本，观察负载情况',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'doing',
        monkey: '本人', createdAt: off(-125), plannedEnd: off(198),
        actualStart: stamp(-60, '09:40'), actualEnd: null, totalMinutes: 320
      },
      {
        id: 't2', title: '决策树、故障洞察相关服务生产稳定性保障',
        notes: '进展：12.3 完成故障洞察规则回归，误报率 6.8% → 3.2%\n下一步：补充决策树兜底分支的压测用例',
        importance: 'important', urgency: 'urgent', priority: 1, status: 'doing',
        monkey: '本人', createdAt: off(-14), plannedEnd: off(14),
        actualStart: stamp(-6, '14:10'), actualEnd: null, totalMinutes: 210
      },
      {
        id: 't3', title: 'ES 集群索引过期数据清理',
        notes: '进展：异常 CNZ049860 主机无 ping 指标已定位\n下一步：提交 PR002025102515935，推动评审合入',
        importance: 'important', urgency: 'normal', priority: 2, status: 'followup',
        monkey: '', createdAt: off(-46), plannedEnd: off(9),
        actualStart: stamp(-30, '10:00'), actualEnd: null, totalMinutes: 95
      },
      {
        id: 't4', title: '告警融合工具团队试点',
        notes: '进展：重庆 KAFKA 集群预演通过\n下一步：收集试点团队反馈，收敛规则模板',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'blocked',
        monkey: '运维组', createdAt: off(-20), plannedEnd: off(5),
        actualStart: stamp(-18, '09:30'), actualEnd: null, totalMinutes: 140
      },
      {
        id: 't5', title: 'Prometheus 采集问题收集、处理，方案检视优化',
        notes: '进展：采集缺失主机清单收敛到 12 台\n下一步：输出统一采集规范 v1',
        importance: 'important', urgency: 'normal', priority: 2, status: 'followup',
        monkey: '', createdAt: off(-65), plannedEnd: off(21),
        actualStart: stamp(-40, '15:00'), actualEnd: null, totalMinutes: 60
      },
      {
        id: 't6', title: 'PA Portal 组件清理访问下线组件',
        notes: '进展：待确认访问方\n下一步：与门户团队确认下线窗口',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'blocked',
        monkey: '门户团队', createdAt: off(-70), plannedEnd: '',
        actualStart: null, actualEnd: null, totalMinutes: 0
      },
      {
        id: 't7', title: 'VMware 虚拟机迁移到国产超融合 SmartX 平台 - CQA',
        notes: '进展：迁移清单已确认 8 台\n下一步：等待机房窗口',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'blocked',
        monkey: '机房', createdAt: off(-70), plannedEnd: '',
        actualStart: stamp(-50, '11:00'), actualEnd: null, totalMinutes: 15
      },
      {
        id: 't8', title: 'VMware 虚拟机迁移到国产超融合 SmartX 平台 - SZB',
        notes: '进展：4 台已迁移完成\n下一步：验证业务连通性',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'doing',
        monkey: '', createdAt: off(-70), plannedEnd: off(30),
        actualStart: stamp(-4, '10:20'), actualEnd: null, totalMinutes: 80
      },
      {
        id: 't9', title: '寿险稳定提升专项进展',
        notes: '进展：专项周报已发出\n下一步：跟进 3 项遗留风险项',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'todo',
        monkey: '本人', createdAt: off(-100), plannedEnd: off(7),
        actualStart: null, actualEnd: null, totalMinutes: 0
      },
      {
        id: 't10', title: 'Argus 数据库脚本更新（REQ202612111604672）',
        notes: '进展：变更单已审批\n下一步：12.14 窗口执行脚本并验证',
        importance: 'important', urgency: 'urgent', priority: 1, status: 'blocked',
        monkey: '本人', createdAt: off(-3), plannedEnd: off(0),
        actualStart: stamp(0, '09:20'), actualEnd: null, totalMinutes: 45
      },
      {
        id: 't11', title: '周三提供根因准确率打分 SKILL',
        notes: '进展：评分口径已对齐 3 类场景\n下一步：完成 SKILL 初版并提交评审',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'todo',
        monkey: '', createdAt: off(-5), plannedEnd: off(2),
        actualStart: null, actualEnd: null, totalMinutes: 0
      },
      {
        id: 't12', title: '每日检查 CAS 分析运行情况',
        notes: '检查项：各领域分析成功率、告警量、并发受限、执行耗时\n进展：12.13 成功率 99.2%，并发受限 2 次\n下一步：跟踪并发受限原因',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'followup',
        monkey: '本人', createdAt: off(-30), plannedEnd: '',
        actualStart: stamp(-30, '09:10'), actualEnd: null, totalMinutes: 260
      },
      {
        id: 't13', title: 'BIA 指标补全和校准',
        notes: '进展：补齐 12 个二级指标\n下一步：与数据平台确认口径',
        importance: 'normal', urgency: 'normal', priority: 2, status: 'todo',
        monkey: '', createdAt: off(-40), plannedEnd: off(10),
        actualStart: null, actualEnd: null, totalMinutes: 0
      },
      {
        id: 't14', title: '基础链路 Model 组件接入 Detector 监控',
        notes: '进展：接入方案评审通过\n下一步：灰度 10% 流量',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'followup',
        monkey: '', createdAt: off(-35), plannedEnd: '',
        actualStart: stamp(-32, '14:00'), actualEnd: null, totalMinutes: 30
      },
      {
        id: 't15', title: '生成故障注入脚本',
        notes: '进展：脚本框架完成\n下一步：补充 3 个故障场景',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'followup',
        monkey: '本人', createdAt: off(-25), plannedEnd: off(4),
        actualStart: stamp(-20, '16:00'), actualEnd: null, totalMinutes: 120
      },
      {
        id: 't16', title: 'PKS 集群内 DNS 解析报错（INC2026121549031）',
        notes: '进展：已提供临时 hosts 方案\n下一步：等网络组定位根因',
        importance: 'normal', urgency: 'urgent', priority: 2, status: 'doing',
        monkey: '网络组', createdAt: off(-2), plannedEnd: off(1),
        actualStart: stamp(-1, '15:20'), actualEnd: null, totalMinutes: 55
      },
      {
        id: 't17', title: '出保前变更记录整理',
        notes: '进展：已按设备维度导出变更清单\n下一步：归档到共享盘',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'done',
        monkey: '', createdAt: off(-60), plannedEnd: '',
        actualStart: stamp(-9, '10:00'), actualEnd: stamp(-4, '17:10'), totalMinutes: 70
      },
      {
        id: 't18', title: '完成 DATA 覆盖报表',
        notes: '进展：报表已通过业务方确认',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'done',
        monkey: '', createdAt: off(-45), plannedEnd: '',
        actualStart: stamp(-12, '09:00'), actualEnd: stamp(-8, '16:40'), totalMinutes: 100
      },
      {
        id: 't19', title: '备份恢复演练材料归档',
        notes: '关闭原因：演练计划取消，材料并入年度专项',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'closed',
        monkey: '', createdAt: off(-55), plannedEnd: '',
        actualStart: stamp(-30, '11:00'), actualEnd: stamp(-20, '15:00'), totalMinutes: 50
      },
      {
        id: 't20', title: '年度技改预算材料',
        notes: '进展：初稿框架已搭好\n下一步：补充 3 个项目的投入产出测算',
        importance: 'important', urgency: 'normal', priority: 2, status: 'todo',
        monkey: '', createdAt: off(-12), plannedEnd: off(40),
        actualStart: null, actualEnd: null, totalMinutes: 0
      },
      {
        id: 't21', title: '资源组合规治理通知转发（科技&集团本部）',
        notes: '进展：已转发至各团队接口人\n下一步：收集反馈',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'todo',
        monkey: '', createdAt: off(-4), plannedEnd: '',
        actualStart: null, actualEnd: null, totalMinutes: 0
      },
      {
        id: 't22', title: '业务连续性自评估进展通知（2026 年）',
        notes: '进展：待阅读并确认自评估范围\n下一步：回复邮件',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'todo',
        monkey: '', createdAt: off(-4), plannedEnd: '',
        actualStart: null, actualEnd: null, totalMinutes: 0
      },
      {
        id: 't23', title: '临时：MINMAX 跑批任务堆积原因排查',
        notes: '进展：堆积为上游重跑导致，已清理\n下一步：与上游确认重跑策略',
        importance: 'important', urgency: 'urgent', priority: 1, status: 'done',
        monkey: '本人', createdAt: off(0), plannedEnd: '',
        actualStart: stamp(0, '10:40'), actualEnd: stamp(0, '11:45'), totalMinutes: 65
      },
      {
        id: 't24', title: '临时：Argus 告警规则误报确认',
        notes: '进展：确认为阈值配置过严\n下一步：等待监控组调整阈值后复核',
        importance: 'important', urgency: 'normal', priority: 2, status: 'blocked',
        monkey: '监控组', createdAt: off(0), plannedEnd: '',
        actualStart: stamp(0, '11:30'), actualEnd: null, totalMinutes: 15
      },
      {
        id: 't25', title: '季度容量评估报告',
        notes: '进展：报告已提交\n下一步：无',
        importance: 'important', urgency: 'normal', priority: 2, status: 'done',
        monkey: '', createdAt: off(-9), plannedEnd: '',
        actualStart: stamp(-3, '09:30'), actualEnd: stamp(-1, '17:20'), totalMinutes: 90
      },
      {
        id: 't26', title: '回复安全扫描整改说明',
        notes: '进展：已回复并关闭 3 项问题',
        importance: 'normal', urgency: 'urgent', priority: 2, status: 'done',
        monkey: '', createdAt: off(-8), plannedEnd: '',
        actualStart: stamp(-2, '10:00'), actualEnd: stamp(-1, '11:10'), totalMinutes: 40
      },
      {
        id: 't27', title: '更新值班手册',
        notes: '进展：已更新应急联系人章节',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'done',
        monkey: '', createdAt: off(-7), plannedEnd: '',
        actualStart: stamp(-3, '14:00'), actualEnd: stamp(-2, '15:20'), totalMinutes: 35
      },
      {
        id: 't28', title: '线上问题复盘（支付超时告警）',
        notes: '进展：复盘纪要已发出',
        importance: 'important', urgency: 'urgent', priority: 2, status: 'done',
        monkey: '', createdAt: off(-6), plannedEnd: '',
        actualStart: stamp(-4, '09:00'), actualEnd: stamp(-3, '16:00'), totalMinutes: 75
      },
      {
        id: 't29', title: '提交网络变更申请',
        notes: '进展：申请已提交待审批',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'done',
        monkey: '', createdAt: off(-8), plannedEnd: '',
        actualStart: stamp(-6, '10:00'), actualEnd: stamp(-5, '10:30'), totalMinutes: 20
      },
      {
        id: 't30', title: '巡检脚本优化',
        notes: '进展：已合并到巡检平台',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'done',
        monkey: '', createdAt: off(-10), plannedEnd: '',
        actualStart: stamp(-7, '13:30'), actualEnd: stamp(-6, '15:00'), totalMinutes: 55
      },
      {
        id: 't31', title: '日志平台容量评估',
        notes: '进展：待补充近 6 个月存储增长曲线',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'todo',
        monkey: '', createdAt: off(-15), plannedEnd: off(25),
        actualStart: null, actualEnd: null, totalMinutes: 0
      },
      {
        id: 't32', title: '团队周报模板整理',
        notes: '进展：模板已发布',
        importance: 'normal', urgency: 'normal', priority: 3, status: 'done',
        monkey: '', createdAt: off(-11), plannedEnd: '',
        actualStart: stamp(-8, '16:00'), actualEnd: stamp(-7, '17:00'), totalMinutes: 25
      }
    ];

    function item(taskId, source, minutes, addedAt) {
      return { taskId: taskId, source: source, minutes: minutes, addedAt: addedAt };
    }

    var days = {};
    days[off(0)] = {
      items: [
        item('t12', 'pool', 25, stamp(0, '09:05')),
        item('t10', 'pool', 45, stamp(0, '09:20')),
        item('t11', 'pool', 0, stamp(0, '09:22')),
        item('t1', 'pool', 30, stamp(0, '09:30')),
        item('t22', 'pool', 0, stamp(0, '09:35')),
        item('t23', 'adhoc', 65, stamp(0, '10:40')),
        item('t24', 'adhoc', 15, stamp(0, '11:30'))
      ]
    };
    days[off(-1)] = {
      items: [
        item('t12', 'pool', 35, stamp(-1, '09:10')),
        item('t8', 'pool', 60, stamp(-1, '09:40')),
        item('t3', 'pool', 25, stamp(-1, '14:00')),
        item('t13', 'pool', 0, stamp(-1, '15:00')),
        item('t26', 'pool', 40, stamp(-1, '10:00'))
      ]
    };
    days[off(-2)] = {
      items: [
        item('t5', 'pool', 40, stamp(-2, '09:30')),
        item('t14', 'pool', 20, stamp(-2, '13:40')),
        item('t27', 'pool', 35, stamp(-2, '15:00'))
      ]
    };
    days[off(-3)] = {
      items: [
        item('t15', 'pool', 50, stamp(-3, '10:00')),
        item('t28', 'pool', 75, stamp(-3, '11:00'))
      ]
    };
    days[off(-4)] = {
      items: [
        item('t17', 'pool', 30, stamp(-4, '10:20')),
        item('t8', 'pool', 30, stamp(-4, '14:00'))
      ]
    };
    days[off(-5)] = {
      items: [
        item('t5', 'pool', 30, stamp(-5, '09:30')),
        item('t29', 'pool', 20, stamp(-5, '16:00'))
      ]
    };
    days[off(-6)] = {
      items: [
        item('t30', 'pool', 55, stamp(-6, '13:30')),
        item('t16', 'adhoc', 30, stamp(-6, '17:00'))
      ]
    };
    days[off(-7)] = {
      items: [
        item('t15', 'pool', 40, stamp(-7, '09:40')),
        item('t32', 'pool', 25, stamp(-7, '16:30'))
      ]
    };
    days[off(-8)] = {
      items: [
        item('t18', 'pool', 100, stamp(-8, '09:00'))
      ]
    };

    return { version: 1, tasks: tasks, days: days };
  }

  window.GTD_SEED = { build: buildSeed };
})();
