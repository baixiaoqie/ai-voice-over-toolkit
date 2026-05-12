"""
抖音链接解析服务
"""

import re
import json
import requests
from typing import Dict, Optional
from app.core import logger

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) "
        "AppleWebKit/605.1.15 (KHTML, like Gecko) EdgiOS/121.0.2277.107 "
        "Version/17.0 Mobile/15E148 Safari/604.1"
    ),
    "Accept": "text/html,application/xhtml+xml",
    "Accept-Language": "zh-CN,zh;q=0.9",
}


def parse_douyin_link(share_text: str) -> Dict:
    """解析抖音分享链接，返回视频信息"""
    logger.info(f"开始解析抖音链接: {share_text[:50]}...")
    
    # 1. 提取 URL
    urls = re.findall(r'http[s]?://[^\s]+', share_text)
    if not urls:
        raise ValueError("未找到有效的分享链接")

    share_url = urls[0]
    
    # 2. 跟随重定向获取视频 ID
    resp = requests.get(share_url, headers=HEADERS, timeout=10)
    video_id = resp.url.split("?")[0].strip("/").split("/")[-1]
    
    # 3. 访问分享页面
    share_page_url = f"https://www.iesdouyin.com/share/video/{video_id}"
    response = requests.get(share_page_url, headers=HEADERS, timeout=15)
    response.raise_for_status()

    # 4. 解析 _ROUTER_DATA
    pattern = re.compile(r"window\._ROUTER_DATA\s*=\s*(.*?)</script>", flags=re.DOTALL)
    find_res = pattern.search(response.text)
    if not find_res or not find_res.group(1):
        raise ValueError("解析视频信息失败：未找到 _ROUTER_DATA")

    json_data = json.loads(find_res.group(1).strip())
    
    # 5. 提取视频数据
    VIDEO_ID_PAGE_KEY = "video_(id)/page"
    NOTE_ID_PAGE_KEY = "note_(id)/page"

    if VIDEO_ID_PAGE_KEY in json_data.get("loaderData", {}):
        data = json_data["loaderData"][VIDEO_ID_PAGE_KEY]["videoInfoRes"]["item_list"][0]
    elif NOTE_ID_PAGE_KEY in json_data.get("loaderData", {}):
        data = json_data["loaderData"][NOTE_ID_PAGE_KEY]["videoInfoRes"]["item_list"][0]
    else:
        raise ValueError("无法解析视频信息：找不到 loaderData")

    # 6. 提取字段
    video_url = data["video"]["play_addr"]["url_list"][0].replace("playwm", "play")
    title = data.get("desc", "").strip() or f"douyin_{video_id}"
    title = re.sub(r'[\\/:*?"<>|]', '_', title)
    
    author = data.get("author", {}).get("nickname", "未知")
    statistics = data.get("statistics", {})
    
    result = {
        "video_id": video_id,
        "title": title,
        "author": author,
        "download_url": video_url,
        "likes": statistics.get("digg_count", 0),
        "comments": statistics.get("comment_count", 0),
        "shares": statistics.get("share_count", 0),
        "cover": data.get("video", {}).get("cover", {}).get("url_list", [""])[0],
    }
    
    logger.info(f"成功解析视频: {title} (作者: {author})")
    return result
