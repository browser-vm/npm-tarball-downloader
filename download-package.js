const https = require('https');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const PACKAGE_NAME = process.argv[2]; // e.g., 'react'
const PACKAGE_VERSION = process.argv[3] || 'latest'; // e.g., '18.2.0' or defaults to latest

if (!PACKAGE_NAME) {
  console.error('Usage: node download-package.js <package-name> [version]');
  process.exit(1);
}

const getTarballUrl = (pkg, version) => {
  try {
    // specific version or tag (latest)
    const query = version ? `${pkg}@${version}` : pkg;
    
    // Use npm view to get the tarball URL in JSON format
    // This is safer than constructing URLs manually as it handles scoped packages correctly
    const url = execSync(`npm view ${query} dist.tarball`, { encoding: 'utf8' }).trim();
    
    if (!url) {
      throw new Error(`Could not find tarball for ${query}`);
    }
    
    return url;
  } catch (error) {
    console.error(`Error fetching metadata: ${error.message}`);
    process.exit(1);
  }
};

const downloadFile = (url, dest) => {
  const file = fs.createWriteStream(dest);
  
  console.log(`Downloading ${url}...`);

  https.get(url, (response) => {
    if (response.statusCode !== 200) {
      console.error(`Failed to download: Status Code ${response.statusCode}`);
      fs.unlink(dest, () => {}); // Delete partial file
      return;
    }

    response.pipe(file);

    file.on('finish', () => {
      file.close(() => {
        console.log(`Success: Saved to ${dest}`);
      });
    });
  }).on('error', (err) => {
    fs.unlink(dest, () => {}); // Delete partial file
    console.error(`Error downloading file: ${err.message}`);
  });
};

// Main execution
const tarballUrl = getTarballUrl(PACKAGE_NAME, PACKAGE_VERSION);
const filename = path.basename(tarballUrl);
downloadFile(tarballUrl, filename);
