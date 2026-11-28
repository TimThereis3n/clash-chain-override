/**
 * Clash / Mihomo Script Override: Chained Proxy Routing (Airport -> Self-Hosted VPS)
 *
 * Automatically injects a self-hosted VLESS-Reality VPS exit node and generates
 * dialer-proxy chained nodes for each upstream subscription proxy, enabling
 * seamless switching between chained routing, direct airport routing, and
 * direct VPS routing.
 */
function main(config) {
  // Override DNS: Fake-IP with rule-aware split resolution (AliDNS/DNSPod for CN & private, Cloudflare/Google DoH for remote to prevent leaks)
  config.dns = {
    enable: true,
    ipv6: false,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "respect-rules": true,
    "default-nameserver": ["223.5.5.5", "119.29.29.29"],
    "proxy-server-nameserver": ["223.5.5.5", "119.29.29.29"],
    nameserver: [
      "https://1.1.1.1/dns-query",
      "https://8.8.8.8/dns-query"
    ],
    "nameserver-policy": {
      "geosite:cn,private": ["223.5.5.5", "119.29.29.29"]
    }
  };
  
  config.proxies = config.proxies || [];
  config["proxy-groups"] = config["proxy-groups"] || [];

  // Skip injection if the profile already belongs to a standalone self-hosted subscription
  if (config.proxies.some(p => p.name === "SG_MyOwn")) {
    return config;
  }

  // 1. Collect valid upstream subscription nodes while filtering out metadata/notice entries
  const airportNodes = config.proxies
    .map(p => p.name)
    .filter(name => !/剩余流量|套餐到期|官网|重置|过期/.test(name));

  if (airportNodes.length === 0) return config;

  // 2. Base configuration for the self-hosted VLESS-Reality exit node (replace placeholders before use)
  const myBaseNode = {
    type: "vless",
    server: "<YOUR_VPS_IP>",
    port: 443,
    uuid: "<YOUR_VLESS_UUID>",
    network: "tcp",
    tls: true,
    udp: true,
    servername: "aws.amazon.com",
    "reality-opts": {
      "public-key": "<YOUR_REALITY_PUBLIC_KEY>",
      "short-id": "<YOUR_REALITY_SHORT_ID>"
    },
    "client-fingerprint": "chrome"
  };

  // 3. Register direct VPS exit node (bypasses upstream subscription proxies)
  config.proxies.push({
    ...myBaseNode,
    name: "Computer→VPS→Target"
  });

  // 4. Generate a chained exit node (via dialer-proxy) for each upstream subscription node
  const chainNodeNames = [];
  airportNodes.forEach(nodeName => {
    const chainName = `${nodeName} → VPS`;
    chainNodeNames.push(chainName);
    config.proxies.push({
      ...myBaseNode,
      name: chainName,
      "dialer-proxy": nodeName
    });
  });

  // 5. Promote the primary select group to "Switch Mode" and rewrite downstream rule/group references
  const mainGroup = config["proxy-groups"].find(g => g.type === "select");
  if (mainGroup) {
    const oldName = mainGroup.name;
    mainGroup.name = "Switch Mode";
    mainGroup.proxies = [
      "Computer→Airport→VPS→Target",
      "Computer→Airport→Target",
      "Computer→VPS→Target"
    ];

    if (Array.isArray(config.rules)) {
      config.rules = config.rules.map(rule => {
        const parts = rule.split(",");
        if (parts.length >= 2 && parts[parts.length - 1] === oldName) {
          parts[parts.length - 1] = "Switch Mode";
          return parts.join(",");
        }
        if (parts.length >= 3 && parts[parts.length - 2] === oldName) {
          parts[parts.length - 2] = "Switch Mode";
          return parts.join(",");
        }
        return rule;
      });
    }

    config["proxy-groups"].forEach(g => {
      if (g !== mainGroup && Array.isArray(g.proxies)) {
        g.proxies = g.proxies.map(p => (p === oldName ? "Switch Mode" : p));
      }
    });

    config["proxy-groups"] = [
      mainGroup,
      ...config["proxy-groups"].filter(g => g !== mainGroup)
    ];
  }

  // 6. Insert chained and direct upstream node selector pools immediately below "Switch Mode"
  config["proxy-groups"].splice(
    1,
    0,
    {
      name: "Computer→Airport→VPS→Target",
      type: "select",
      proxies: chainNodeNames
    },
    {
      name: "Computer→Airport→Target",
      type: "select",
      proxies: airportNodes
    }
  );

  return config;
}
