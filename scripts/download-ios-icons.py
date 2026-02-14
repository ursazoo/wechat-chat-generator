#!/usr/bin/env python3
"""iPhone 状态栏图标下载脚本"""

import os
import urllib.request

ICON_DIR = "/Users/rabbitsbear/project/mine/wechat-chat-generator/src/assets/icons/ios-status"
os.makedirs(ICON_DIR, exist_ok=True)

# 图标列表
ICONS = {
    "wifi": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/50cd97875552cc335e2b1e693fe4c89d.png",
    "cellular-signal": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/d46076ac5e0e9cc450730cc189e8ce8d.png",
    "dual-cellular": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/0f5f8779e25ff2dd5a2dbb0ca9948258.png",
    "airplane-mode": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/72dcfd158097d05066fda2a2b8f85764.png",
    "5g": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/be9e84ce48fbc5def21b16015963718a.png",
    "5g-uc": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/b3eb38ba7a0efb55cfea3cc60ee1423f.png",
    "5g-plus": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/5c02f0a98eb82babe79cc1c13974dc6e.png",
    "5g-uw": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/e2b1c32cc597fbd92a6a5c7d78747e72.png",
    "5g-e": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/f674adf37893f558f221b8de6e29a08f.png",
    "lte": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/d5434e0060494f5a4d0537e591c6fec7.png",
    "4g": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/28e99b8ea0738198544319621da54d8e.png",
    "3g": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/41a88e7b45b5695665309f5f308b69f6.png",
    "edge": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/d3984ae82ecdcbcc8cd8034ea03036bf.png",
    "gprs": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/a748b12d27a9a54796d3d052a48a2b17.png",
    "sos": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/d55f4c8e76f3304524dc45d4ec9cefbf.png",
    "satellite": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/a49d8a6608e604b6fc77d05c6d8a7ef4.png",
    "sat": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/72d8483c011a0545d272acf8478e8b18.png",
    "hotspot-connected": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/75b1f7aa4c234d5b424188a7514c6dc5.png",
    "vpn": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/dccfa5a4c4db0061993c65f2a5e5c451.png",
    "navigation": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/9a9566efd199fd50ebaf4afaa1c645e3.png",
    "hotspot-indicator": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/5d3c8bb5895a0d416978c401b1347795.png",
    "call": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/f09e0d0503e21988a4e2a33f6fe3a828.png",
    "facetime": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/9f0e3c8eb51d56a1552fc9b7eb3ca3b5.png",
    "recording": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/2cb386127e6d2716cf7b40ffff5d249b.png",
    "camera": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/cbffbf3b26a10876bcb8852aaaf15b36.png",
    "microphone": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/e523905b4f2879594bac018308b14ac3.png",
    "sync": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/fe74a255dfda8b797b549ea505888181.png",
    "network-activity": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/e1525275666d101d32f72e05f9362557.png",
    "call-forwarding": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/1c2eff0bd4a1e40c04156c50c0d6b57f.png",
    "lock": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/83a40a206413ddcc12de0a44bb0b2d82.png",
    "do-not-disturb": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/5695f9e21d0db855d8247633540ccc7b.png",
    "orientation-lock": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/978a1fa19a6db720ab41e13b26f694b4.png",
    "location": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/820ecbed10294ce879b7601550de3f0a.png",
    "alarm": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/d45db9b31c7011b9ecb7e4634910a5ee.png",
    "headphones": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/60b46a66de84762739a5824559fef4b4.png",
    "battery": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/1acb05662c307903ccb6e0128a24017c.png",
    "battery-charging": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/aab3161f0b5c02018aa65dbb63e21cda.png",
    "bluetooth-battery": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/b69212854aeaaa302fd47edf1e87e1ae.png",
    "airplay": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/2e7f5cdd9667b67b77dbfec901689a59.png",
    "voice-control": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/e1860fda2ab96569c3d553de4a4aa809.png",
    "tty": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/f91abeae0a41c277aafea213550e1d53.png",
    "carplay": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/69e11dedc793e3d4c5d9828daee0c4cc.png",
    "siri-eyes-free": "https://help.apple.com/assets/68FABD5B6EF504342600E3E5/68FABD6651A6981A5B06A8E9/zh_CN/3bf5beeee72ee0fe2194d9625293cbe5.png",
}

# 下载图标
os.chdir(ICON_DIR)
success_count = 0
fail_count = 0

for name, url in ICONS.items():
    filename = f"{name}.png"
    print(f"下载: {filename}")
    try:
        urllib.request.urlretrieve(url, filename)
        print(f"  ✓ 成功")
        success_count += 1
    except Exception as e:
        print(f"  ✗ 失败: {e}")
        fail_count += 1

print(f"\n下载完成!")
print(f"成功: {success_count}")
print(f"失败: {fail_count}")
print(f"保存位置: {ICON_DIR}")
