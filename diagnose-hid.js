import HID from 'node-hid';
import { platform, arch } from 'os';

console.log('--- System Info ---');
console.log(`Platform: ${platform()}`);
console.log(`Arch: ${arch()}`);
console.log(`Node Version: ${process.version}`);

console.log('\n--- HID Diagnosis ---');
try {
  const devices = HID.devices();
  console.log(`Found ${devices.length} HID devices.`);
  
  devices.forEach((d, i) => {
    console.log(`\nDevice #${i + 1}:`);
    console.log(`  Path: ${d.path}`);
    console.log(`  VID: 0x${d.vendorId.toString(16).padStart(4, '0')} (${d.vendorId})`);
    console.log(`  PID: 0x${d.productId.toString(16).padStart(4, '0')} (${d.productId})`);
    console.log(`  Product: ${d.product}`);
    console.log(`  Manufacturer: ${d.manufacturer}`);
    console.log(`  Usage Page: 0x${d.usagePage?.toString(16)}`);
    console.log(`  Usage: 0x${d.usage?.toString(16)}`);
    console.log(`  Interface: ${d.interface}`);
  });

  // Check for Nuvuria specific target
  const target = devices.find(d => d.vendorId === 0x10c4 && d.productId === 0x0005);
  if (target) {
    console.log('\n[SUCCESS] Target Nuvuria Mouse (VID 0x10C4, PID 0x0005) FOUND!');
  } else {
    console.log('\n[WARNING] Target Nuvuria Mouse (VID 0x10C4, PID 0x0005) NOT found.');
  }

} catch (error) {
  console.error('[CRITICAL] Failed to load or use node-hid:', error);
}
