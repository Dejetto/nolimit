const fs = require('fs');
const path = require('path');

// Function to render admin page with consistent components
function renderAdminPage(pageTitle, content, customScripts = '') {
  const headerPath = path.join(__dirname, '../views/adm/header.html');
  const navbarPath = path.join(__dirname, '../views/adm/navbar.html');
  const sidebarPath = path.join(__dirname, '../views/adm/sidebar.html');
  const footerPath = path.join(__dirname, '../views/adm/footer.html');
  
  try {
    let header = fs.readFileSync(headerPath, 'utf8');
    const navbar = fs.readFileSync(navbarPath, 'utf8');
    const sidebar = fs.readFileSync(sidebarPath, 'utf8');
    const footer = fs.readFileSync(footerPath, 'utf8');
    
    // Update page title
    header = header.replace('| Admin', `| ${pageTitle}`);
    
    return header + navbar + sidebar + content + footer;
  } catch (error) {
    console.error('Error reading template files:', error);
    return content; // Fallback to just content
  }
}

module.exports = { renderAdminPage };
