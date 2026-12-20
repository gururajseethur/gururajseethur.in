/**
 * VERIFIED CYBERSECURITY PORTFOLIO DATA
 * Defensive engineering only — no exploit steps, no lab access details, no invented metrics.
 */

export const cyberContent = {
  hero: {
    eyebrow: 'Cybersecurity Engineering',
    name: 'Gururaj Seethur',
    role: 'Think critically. Build securely.',
    summary:
      'I build local-first security tools and study how systems can be defended. My work covers AI-assisted alert triage, threat intelligence and network architecture, with a creative background that shapes how I document and communicate it.',
  },

  projects: [
    {
      slug: 'aicp-soc-control-plane',
      title: 'AICP (AI-Assisted SOC Control Plane)',
      shortTitle: 'AICP · AI-Assisted SOC Control Plane',
      year: '2026',
      category: 'Security Automation',
      workType: 'Independent',
      workLabel: 'Independent Engineering',
      badgeClass: '',
      repo: 'https://github.com/gururajseethur/ai-soc-control-plane',
      tags: ['Python', 'FastAPI', 'Wazuh', 'Ollama', 'SOC Workflows'],
      summary:
        'Centralized defensive control plane designed to coordinate AI-assisted alert triage, structured enrichment, and human-in-the-loop analyst decision workflows.',
      scope: 'Independent defensive engineering repository focused on SOC orchestration boundaries and repeatable triage pipelines.',
      diagram: {
        caption: 'High-level defensive data flow: telemetry ingestion, policy-gated enrichment, and analyst review.',
        nodes: ['Alert Sources', 'Control Plane', 'Policy & Context', 'Analyst Review'],
      },
      sections: [
        {
          heading: 'Engineering Context',
          body: 'Modern security operations teams face high alert volume across disparate tools. AICP models a centralized control plane that normalizes incoming signals, routes context enrichment through bounded workflows, and keeps analysts in control of response decisions.',
        },
        {
          heading: 'Defensive Architecture',
          body: 'The public implementation brings Wazuh alerts into a FastAPI service, prepares their context for a local Ollama model and returns structured assessments for human review.',
        },
        {
          heading: 'Outcome & Scope',
          body: 'The repository demonstrates structured local triage without a cloud model API. Analysts review assessments before using them to inform decisions.',
        },
      ],
    },
    {
      slug: 'self-hosted-security-homelab',
      title: 'Self-Hosted Security Homelab & Infrastructure',
      shortTitle: 'Self-Hosted Security Homelab',
      year: '2026',
      category: 'Cybersecurity',
      workType: 'Independent',
      workLabel: 'Independent Engineering',
      badgeClass: '',
      repo: 'https://github.com/gururajseethur/self-hosted-ai-infrastructure',
      tags: ['Proxmox', 'pfSense', 'Wazuh', 'Docker', 'Local AI'],
      summary:
        'Self-hosted infrastructure stack for running local AI services, security tooling, and isolated defensive testbeds under controlled network boundaries.',
      scope: 'Independent infrastructure engineering for private, reproducible security and AI experimentation.',
      diagram: {
        caption: 'Segmented homelab layout separating management, isolated service containers, and local AI runtime.',
        nodes: ['Access Boundary', 'Reverse Proxy', 'Container Services', 'Local AI Runtime'],
      },
      sections: [
        {
          heading: 'Infrastructure Purpose',
          body: 'Provides a self-owned environment to validate defensive architectures, test automation pipelines, and run local language models without relying on external cloud telemetry.',
        },
        {
          heading: 'Defensive Design',
          body: 'The lab combines Proxmox virtualisation, pfSense network boundaries and Wazuh monitoring. The linked companion repository documents a containerised AI service stack with Traefik, Prometheus and Grafana.',
        },
        {
          heading: 'Operational Discipline',
          body: 'Emphasizes reproducible configuration, non-privileged container defaults where applicable, and clean separation between experimental sandboxes and core utility services.',
        },
      ],
    },
    {
      slug: 'sentinelmesh-cti-gateway',
      title: 'SentinelMesh Zero-Trust CTI Gateway',
      shortTitle: 'SentinelMesh Zero-Trust CTI Gateway',
      year: '2026',
      category: 'Cybersecurity',
      workType: 'Assessed Training',
      workLabel: 'Spinnaker Analytics · Assessed Training',
      badgeClass: 'is-training',
      repo: 'https://github.com/gururajseethur/sentinelmesh-cti-gateway',
      tags: ['Zero-Trust', 'CTI', 'Node.js', 'Keycloak', 'MISP'],
      summary:
        'Zero-trust Cyber Threat Intelligence (CTI) gateway engineered to validate, filter, and enforce access policies on threat feeds before they reach downstream SOC tools.',
      scope: 'Assessed training project with Spinnaker Analytics, documented in a public project repository.',
      diagram: {
        caption: 'Zero-trust CTI pipeline: external feeds pass schema validation and policy checks before internal distribution.',
        nodes: ['External Feeds', 'Schema & Trust Gate', 'Policy Filter', 'SOC Consumers'],
      },
      sections: [
        {
          heading: 'Problem Addressed',
          body: 'Threat intelligence feeds vary in quality and provenance. Directly ingesting unvalidated indicators into detection systems risks false positives and policy drift.',
        },
        {
          heading: 'Gateway Controls',
          body: 'SentinelMesh checks access tokens against public verification keys before routing authorised requests to threat intelligence and incident-response services.',
        },
        {
          heading: 'Zero-Trust Principles',
          body: 'Treats every upstream feed and downstream consumer as untrusted by default, requiring explicit verification and scoped access rules across the intelligence pipeline.',
        },
      ],
    },
    {
      slug: 'smb-cybersecurity-framework',
      title: 'SMB Cybersecurity Framework (CIS Controls v8)',
      shortTitle: 'SMB Cybersecurity Framework (CIS v8)',
      year: '2026',
      category: 'Architecture & Governance',
      workType: 'Assessed Training',
      workLabel: 'Spinnaker Analytics · Assessed Training',
      badgeClass: 'is-training',
      repo: 'https://github.com/gururajseethur/smb-cybersecurity-framework',
      tags: ['CIS v8', 'Governance', 'Suricata', 'Fail2Ban', 'ClamAV'],
      summary:
        'Structured, resource-conscious cybersecurity governance and baseline control framework tailored for Small and Medium Businesses using CIS Controls v8.',
      scope: 'Assessed training project with Spinnaker Analytics, validated in an isolated small-business lab scenario.',
      diagram: {
        caption: 'Phased CIS Controls v8 alignment from asset inventory and identity hygiene to recovery readiness.',
        nodes: ['Asset & Identity', 'Baseline Hardening', 'Monitoring & Logging', 'Backup & Recovery'],
      },
      sections: [
        {
          heading: 'Practical Governance',
          body: 'Small and medium organizations often lack dedicated security teams. This framework translates CIS Controls v8 Implementation Group priorities into actionable, phased defensive baselines.',
        },
        {
          heading: 'Core Control Domains',
          body: 'Covers enterprise asset inventory, access control hygiene, endpoint configuration baselines, centralized logging foundations, and resilient backup practices.',
        },
        {
          heading: 'Outcome & Evidence',
          body: 'The public repository records lab validation and ties open-source controls to CIS Controls v8 Implementation Group 1. These checks describe the lab scenario.',
        },
      ],
    },
    {
      slug: 'wireless-network-security-analysis',
      title: 'Wireless Network Security Analysis (Wi-Fi & Bluetooth)',
      shortTitle: 'Wireless Network Security (Wi-Fi & Bluetooth)',
      year: '2026',
      category: 'Cybersecurity',
      workType: 'Assessed Training',
      workLabel: 'Spinnaker Analytics · Assessed Training',
      badgeClass: 'is-training',
      repo: '',
      tags: ['Network Security', 'Wi-Fi Hardening', 'Bluetooth', 'Defensive Assessment'],
      summary:
        'Assessed training study examining wireless attack surfaces across Wi-Fi and Bluetooth protocols, paired with defensive configuration and hardening recommendations.',
      scope: 'Completed as assessed training with Spinnaker Analytics. Presented strictly from a defensive engineering perspective.',
      diagram: {
        caption: 'Defensive wireless posture: protocol surface review, authentication hardening, and segmentation.',
        nodes: ['Wireless Surface', 'Auth & Encryption', 'Access Segmentation', 'Hardening Controls'],
      },
      sections: [
        {
          heading: 'Assessed Training Context',
          body: 'Conducted within Spinnaker Analytics assessed training to evaluate how wireless protocols introduce exposure at organizational perimeters and how defenders mitigate those risks.',
        },
        {
          heading: 'Defensive Analysis',
          body: 'Reviewed authentication standards, encryption selection, device pairing hygiene, and rogue-access detection principles across enterprise Wi-Fi and Bluetooth deployments.',
        },
        {
          heading: 'Hardening Outcomes',
          body: 'Documented defensive baselines including strong enterprise authentication, legacy protocol deprecation, guest/corporate VLAN isolation, and peripheral policy controls.',
        },
      ],
    },
    {
      slug: 'enterprise-secure-network-architecture',
      title: 'Secure Network Architecture for a Large Enterprise',
      shortTitle: 'Enterprise Secure Network Architecture',
      year: '2026',
      category: 'Architecture & Governance',
      workType: 'Assessed Training',
      workLabel: 'Spinnaker Analytics · Assessed Training',
      badgeClass: 'is-training',
      repo: '',
      tags: ['Network Security', 'Zero-Trust', 'Segmentation', 'Defense-in-Depth'],
      summary:
        'Assessed training architecture design for a large enterprise network emphasizing zoned segmentation, perimeter defense, controlled east-west traffic, and observability.',
      scope: 'Completed as assessed training with Spinnaker Analytics. High-level defensive topology only.',
      diagram: {
        caption: 'Zoned enterprise topology: perimeter inspection, DMZ isolation, internal trust zones, and telemetry.',
        nodes: ['Edge Perimeter', 'DMZ & Services', 'Segmented Zones', 'Central Telemetry'],
      },
      sections: [
        {
          heading: 'Architectural Objective',
          body: 'Designed a defense-in-depth enterprise network blueprint capable of supporting distinct business units while containing lateral movement and enforcing explicit traffic boundaries.',
        },
        {
          heading: 'Zone & Boundary Design',
          body: 'Separates external-facing services into hardened DMZ segments, isolates critical workloads and administrative planes, and applies least-privilege routing between zones.',
        },
        {
          heading: 'Visibility & Resilience',
          body: 'Integrates centralized log collection points, redundant core paths, and clear egress filtering so security teams maintain visibility without creating single points of failure.',
        },
      ],
    },
    {
      slug: 'cyber-constellation',
      title: 'Cyber Constellation (Security Automation Platform)',
      shortTitle: 'Cyber Constellation · Security Automation',
      year: '2026',
      category: 'Security Automation',
      workType: 'Self-Owned Lab',
      workLabel: 'Self-Owned Security Lab',
      badgeClass: 'is-lab',
      repo: 'https://github.com/gururajseethur/security-automation-platform',
      tags: ['Python', 'Security Automation', 'Self-Hosted', 'Workflow Lab'],
      summary:
        'Self-owned security automation lab exploring modular workflow orchestration, defensive tooling integration, and repeatable alert-handling pipelines.',
      scope: 'Self-owned security automation lab on GitHub — not a production client rollout.',
      diagram: {
        caption: 'Self-owned lab architecture: modular automation triggers, enrichment adapters, and structured outputs.',
        nodes: ['Event Triggers', 'Automation Core', 'Tool Adapters', 'Audit Output'],
      },
      sections: [
        {
          heading: 'Lab Purpose',
          body: 'Created as a personal engineering lab to prototype how disparate defensive utilities and notification channels can be connected through maintainable automation patterns.',
        },
        {
          heading: 'Modular Design',
          body: 'Focuses on clean adapter boundaries, idempotent workflow steps, and transparent error handling so automation failures are observable rather than silent.',
        },
        {
          heading: 'Clarification of Scope',
          body: 'This project is a self-owned security automation lab maintained for engineering exploration and learning, not a production client deployment.',
        },
      ],
    },
  ],

  capabilities: [
    {
      title: 'Defensive Security & SOC Engineering',
      summary: 'Designing structured triage, threat-intelligence validation, and least-privilege operational workflows.',
      bullets: [
        'AI-assisted alert triage & human-in-the-loop control planes',
        'Zero-trust CTI ingestion, schema validation & policy filtering',
        'Vulnerability assessment & defensive remediation framing',
      ],
    },
    {
      title: 'Network & Enterprise Architecture',
      summary: 'Segmenting networks, hardening wireless surfaces, and establishing defense-in-depth boundaries.',
      bullets: [
        'Zoned enterprise network design & east-west containment',
        'Wi-Fi & Bluetooth defensive surface analysis & hardening',
        'CIS Controls v8 governance & SMB baseline implementation',
      ],
    },
    {
      title: 'Self-Hosted Infrastructure & Automation',
      summary: 'Building reproducible, privacy-preserving labs and modular security automation pipelines.',
      bullets: [
        'Containerized self-hosted AI & security lab environments',
        'Python-based workflow orchestration & tool integration',
        'Clear separation of lab sandboxes and control surfaces',
      ],
    },
    {
      title: 'Cross-Disciplinary Precision',
      summary: 'Applying years of production discipline—clarity, pacing, and attention to detail—to security engineering.',
      bullets: [
        'Clear executive & technical documentation without filler',
        'Bilingual communication in English and Kannada',
        'Structured troubleshooting under real delivery timelines',
      ],
    },
  ],

  credentials: [
    {
      title: 'Certified Ethical Hacker (CEH)',
      issuer: 'EC-Council',
      date: 'Issued Sep 2024 · Expires Sep 2027',
      highlight: true,
    },
    {
      title: 'Master Diploma in Cyber Security & Ethical Hacking',
      issuer: 'Boston Institute of Analytics (BIA)',
      date: '2025–2026 · Assessed OJT Apr–Oct 2026',
      highlight: true,
    },
    {
      title: 'Cybersecurity Skills Certification',
      issuer: 'Elevate Labs',
      date: 'Nov 2025',
      highlight: false,
    },
    {
      title: 'Ethical Hacking & Cyber Security Workshop',
      issuer: 'Techobytes Technologies with IISc Bengaluru Student Council',
      date: 'Sep 2025',
      highlight: false,
    },
    {
      title: 'Drone Forensics',
      issuer: 'Aeroworks Drone Technologies / Forensic Experts',
      date: 'Apr 2025',
      highlight: false,
    },
    {
      title: 'Offensive Cyber Security',
      issuer: 'InLighnX Global',
      date: 'Apr 2025 · Credential title',
      highlight: false,
    },
    {
      title: 'Execution, persistence, privilege escalation and evasion',
      issuer: 'Infosec',
      date: 'Mar 2025 · Credential title',
      highlight: false,
    },
    {
      title: 'Introduction to Security Principles in Cloud Computing',
      issuer: 'Google Cloud',
      date: 'Mar 2025',
      highlight: false,
    },
    {
      title: 'Network Foundations and Addressing',
      issuer: 'Packt',
      date: 'Nov 2024',
      highlight: false,
    },
  ],

  journey: [
    {
      role: 'Assessed On-the-Job Training & Cybersecurity Engineering',
      org: 'Boston Institute of Analytics (BIA) · Spinnaker Analytics',
      period: '2025–2026 (OJT Apr–Oct 2026)',
      body: 'Completed the BIA Master Diploma in Cyber Security & Ethical Hacking alongside assessed training projects with Spinnaker Analytics covering enterprise network architecture and wireless security analysis, plus independent defensive repositories on GitHub.',
    },
    {
      role: 'Employee of the Quarter',
      org: 'CreditAccess Grameen Limited · Bengaluru',
      period: 'Apr–Jun 2025',
      body: 'Recognised for contributions to Marketing & Communications.',
    },
    {
      role: 'Certified Ethical Hacker (CEH)',
      org: 'EC-Council',
      period: 'Sep 2024 – Sep 2027',
      body: 'Earned EC-Council CEH certification, formalizing foundational security assessment knowledge and pivoting into defensive security engineering and architecture.',
    },
  ],
};
