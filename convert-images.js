const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const assetsDir = './attached_assets/stock_images';
const distDir = './dist/public/assets';

async function convertImagesToWebP() {
  if (!fs.existsSync(assetsDir)) {
    console.log('⚠️  Stock images directory not found');
    return;
  }
  
  const jpgFiles = fs.readdirSync(assetsDir).filter(f => f.endsWith('.jpg'));
  
  if (jpgFiles.length === 0) {
    console.log('⚠️  No JPG files found');
    return;
  }
  
  console.log('🎨 WebP 변환 시작...\n');
  
  let totalOriginal = 0;
  let totalWebP = 0;
  
  for (const file of jpgFiles) {
    const inputPath = path.join(assetsDir, file);
    const outputPath = path.join(distDir, file.replace('.jpg', '.webp'));
    
    try {
      await sharp(inputPath)
        .webp({ quality: 80 })
        .toFile(outputPath);
      
      const jpgSize = fs.statSync(inputPath).size;
      const webpSize = fs.statSync(outputPath).size;
      const reduction = ((1 - webpSize / jpgSize) * 100).toFixed(1);
      
      totalOriginal += jpgSize;
      totalWebP += webpSize;
      
      console.log(`✅ ${file}`);
      console.log(`   JPG: ${(jpgSize/1024).toFixed(0)} KB → WebP: ${(webpSize/1024).toFixed(0)} KB (↓${reduction}%)\n`);
    } catch (err) {
      console.error(`❌ ${file}: ${err.message}`);
    }
  }
  
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📊 변환 완료');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`원본 JPG 총합:    ${(totalOriginal/1024).toFixed(0)} KB`);
  console.log(`변환된 WebP 총합: ${(totalWebP/1024).toFixed(0)} KB`);
  console.log(`절감액:          ${((totalOriginal-totalWebP)/1024).toFixed(0)} KB`);
  console.log(`감소율:          ${((1-totalWebP/totalOriginal)*100).toFixed(1)}%\n`);
}

convertImagesToWebP();
