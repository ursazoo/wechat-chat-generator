/**
 * 批量导出聊天记录为图片
 * 使用 chrome-devtools MCP 自动化操作浏览器
 */

const fs = require('fs');
const path = require('path');

// JSON文件列表
const jsonFiles = [
  '群聊配置-二手交易群1.json',
  '群聊配置-二手交易群2.json',
  '群聊配置-二手交易群3.json',
  '群聊配置-二手交易群4.json',
  '群聊配置-二手交易群5.json',
  '群聊配置-二手交易群6.json',
  '群聊配置-拼车群1.json',
  '群聊配置-拼车群2.json',
  '群聊配置-拼车群3.json',
  '群聊配置-拼车群4.json'
];

// 输出目录
const outputDir = path.join(__dirname, '../screenshots');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// 延迟函数
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// 读取JSON文件内容
const readJsonFile = (filename) => {
  const filePath = path.join(__dirname, '../', filename);
  return fs.readFileSync(filePath, 'utf8');
};

console.log('📸 开始批量导出...');
console.log(`📁 JSON文件数量: ${jsonFiles.length}`);
console.log(`💾 输出目录: ${outputDir}\n`);

// 注意：由于这是MCP环境，实际执行需要在浏览器中进行
// 以下是需要执行的操作步骤：
console.log('\n📋 自动化操作步骤：\n');
console.log('1. 打开浏览器访问: http://localhost:5177/');
console.log('2. 对于每个JSON文件执行：');
console.log('   a. 点击"JSON 编辑"标签');
console.log('   b. 将JSON内容粘贴到textarea');
console.log('   c. 点击"验证并生成"按钮');
console.log('   d. 等待3秒（渲染聊天记录）');
console.log('   e. 滚动聊天区域到底部');
console.log('   f. 点击"📸 导出为图片"按钮');
console.log('   g. 等待2秒（图片生成）');
console.log('   h. 切换到下一个JSON文件\n');

// 导出文件名列表
console.log('📋 将生成的截图文件：\n');
jsonFiles.forEach((file, index) => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  console.log(`${index + 1}. wechat-chat-${file.replace('.json', '')}-${timestamp}.png`);
});

console.log('\n✅ 准备完成！请手动按照上述步骤操作，或者等待MCP自动化脚本执行。');
