export const HARDWARE: readonly { label: string; value: string }[] = [
  { label: 'Designation', value: 'M4K4-D · Makad · M4' },
  { label: 'Compute C0', value: 'Raspberry Pi 5, 2 GB, with the official Active Cooler' },
  { label: 'Eyes D1', value: 'Waveshare ESP32-S3-LCD-4.3, 800×480 IPS, no touch' },
  { label: 'Head C2', value: 'Waveshare ESP32-S3-Zero on the PCB-12 carrier' },
  { label: 'Base C3', value: 'ESP32-S3-DevKitC-1 v1.1 on the PCB-10 carrier' },
  { label: 'Links', value: 'RS-422 differential UART between C0, D1, C2 and C3' },
  { label: 'Yaw', value: 'Waveshare ST3215-HS, −110° to 110°, fed at 11.1 V' },
  { label: 'Pitch / roll', value: 'Feetech STS3045M, pitch −30° to 40°, roll −35° to 35°, 6.3 V' },
  { label: 'Drive', value: 'Differential, Ø84 mm wheels, ~170 mm track, 0.5 m/s wheel cap' },
  { label: 'Pack', value: '2S1P Samsung INR18650-25R, 7.2 V nominal, 18 Wh' },
  { label: 'Come here', value: 'Approach and stop between 0.6 m and 0.9 m' },
  { label: 'Follow me', value: 'Hold about a metre, give up past 3 m, stay under 0.5 m/s' },
  { label: 'Wake words', value: 'M4, M4K4, and Makad' },
  { label: 'Camera', value: 'Raspberry Pi Camera Module 3 Wide on the head' },
  { label: 'Protocol', value: 'WebSocket JSON v1, source makad-control' },
]

export const APP_VERSION = '1.0.0'
export const APP_BUILD = '1'
