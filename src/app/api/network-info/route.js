import os from 'node:os';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function isPrivateIpv4(ip) {
  return (
    ip.startsWith('192.168.') ||
    ip.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)
  );
}

function detectLocalIpv4() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, addrs] of Object.entries(interfaces)) {
    if (!Array.isArray(addrs)) continue;
    const lowerName = name.toLowerCase();
    // Skip virtual / loopback adapters when a real Wi-Fi/LAN IP exists
    const isVirtual = /vethernet|virtual|vmware|vbox|docker|tailscale|wsl|loopback|hyper-v/.test(lowerName);
    const isWifi = /wi-fi|wifi|wlan|wireless/.test(lowerName);

    for (const addr of addrs) {
      if (!addr || addr.internal) continue;
      if (addr.family !== 'IPv4' && addr.family !== 4) continue;
      if (addr.address.startsWith('169.254.')) continue;

      let score = 0;
      if (isPrivateIpv4(addr.address)) score += 10;
      if (isWifi) score += 5;
      if (!isVirtual) score += 4;
      candidates.push({ ip: addr.address, name, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.ip || '127.0.0.1';
}

export async function GET(request) {
  const ip = detectLocalIpv4();
  const urlObj = new URL(request.url);
  const port = urlObj.port || process.env.PORT || '3000';
  const baseUrl = `http://${ip}:${port}`;

  return NextResponse.json({
    ip,
    port,
    baseUrl,
  });
}
