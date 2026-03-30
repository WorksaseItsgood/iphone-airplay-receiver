# iPhone AirPlay Receiver

A Node.js server that allows iPhone/iPad devices to screen mirror to a PC via WiFi using the AirPlay protocol.

![Node.js](https://img.shields.io/badge/Node.js-22+-green)
![License](https://img.shields.io/badge/License-MIT-blue)

## Features

- **Screen Mirroring**: Receives AirPlay video streams from iOS devices
- **Audio Streaming**: Supports audio playback from mirrored content
- **Device Discovery**: Automatic detection via mDNS/Avahi
- **Web UI**: Real-time status and stream monitoring
- **Multi-platform**: Works on Windows, macOS, and Linux

---

## Requirements

- Node.js 22 or higher
- FFmpeg (for video processing)
- Same network connection (WiFi) for iPhone and PC

---

## Installation | Installation

### English

1. **Clone or download this repository**

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Install FFmpeg** (if not already installed):
   
   **Ubuntu/Debian**:
   ```bash
   sudo apt install ffmpeg
   ```
   
   **macOS** (Homebrew):
   ```bash
   brew install ffmpeg
   ```
   
   **Windows**:
   Download from https://ffmpeg.org/download.html

4. **Configure environment**:
   ```bash
   cp .env.example .env
   # Edit .env with your preferences (optional)
   ```

5. **Start the server**:
   ```bash
   npm start
   ```

6. **Open the web UI**:
   - Visit: `http://localhost:5000`

### Français

1. **Cloner ou télécharger ce dépôt**

2. **Installer les dépendances**:
   ```bash
   npm install
   ```

3. **Installer FFmpeg** (si pas déjà installé):
   
   **Ubuntu/Debian**:
   ```bash
   sudo apt install ffmpeg
   ```
   
   **macOS** (Homebrew):
   ```bash
   brew install ffmpeg
   ```
   
   **Windows**:
   Téléchargez depuis https://ffmpeg.org/download.html

4. **Configurer l'environnement**:
   ```bash
   cp .env.example .env
   # Modifier .env avec vos préférences (optionnel)
   ```

5. **Démarrer le serveur**:
   ```bash
   npm start
   ```

6. **Ouvrir l'interface web**:
   - Visitez: `http://localhost:5000`

---

## How to Use | Comment Utiliser

### English

1. Make sure your iPhone/iPad is connected to the same WiFi network as your PC
2. Open the **Control Center** on your iOS device:
   - iPhone X or later: Swipe down from the top-right corner
   - Earlier iPhones: Swipe up from the bottom
3. Tap **Screen Mirroring** (or "Dupliquer l'écran")
4. Select **AirPlay Receiver** from the list
5. Your iPhone screen will now appear in the web viewer

### Français

1. Assurez-vous que votre iPhone/iPad est connecté au même réseau WiFi que votre PC
2. Ouvrez le **Centre de contrôle** sur votre appareil iOS:
   - iPhone X ou ultérieur: Faites glisser depuis le coin supérieur droit
   - iPhones plus anciens: Faites glisser depuis le bas
3. Appuyez sur **Dupliquer l'écran**
4. Sélectionnez **AirPlay Receiver** dans la liste
5. L'écran de votre iPhone apparaîtra dans la visionneuse web

---

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 5000 | Web server port |
| `AIRPLAY_PORT` | 7000 | AirPlay stream port |
| `FFMPEG_PATH` | ffmpeg | Path to FFmpeg binary |
| `LOG_FILE` | ./airplay-receiver.log | Log file path |

---

## Web Interface

The web UI provides:

- **Status Display**: Shows streaming status and connected device
- **Device List**: Lists discovered AirPlay devices on the network
- **Video Viewer**: Displays the mirrored screen content
- **Real-time Updates**: Socket.IO for live status changes

---

## Troubleshooting

### English

- **"No devices found"**: Ensure both devices are on the same network
- **"Stream not starting"**: Check that FFmpeg is installed and in PATH
- **"Connection refused"**: Verify firewall allows ports 5000 and 7000

### Français

- **"Aucun appareil trouvé"**: Vérifiez que les deux appareils sont sur le même réseau
- **"Le flux ne démarre pas"**: Vérifiez que FFmpeg est installé et dans le PATH
- **"Connexion refusée"**: Vérifiez que le pare-feu autorise les ports 5000 et 7000

---

## License

MIT License

---

## Author

**WorksaseItsgood**