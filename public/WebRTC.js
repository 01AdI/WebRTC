const localVideo = document.getElementById("localVideo");
const remoteVideo = document.getElementById("remoteVideo");
const startBtn = document.getElementById("startBtn");
const callBtn = document.getElementById("callBtn");
const hangupBtn = document.getElementById("hangupBtn");

const socket = io();

let localStream;
let pc;

const iceServers = [
  { urls: "stun:stun.l.google.com:19302" }
];

/* START CAMERA */
startBtn.onclick = async () => {
  localStream = await navigator.mediaDevices.getUserMedia({
    video: true,
    audio: true
  });

  localVideo.srcObject = localStream;
  startBtn.disabled = true;
  callBtn.disabled = false;
};

/* CREATE PEER */
function createPeer() {
  pc = new RTCPeerConnection({ iceServers });

  // Send tracks
  localStream.getTracks().forEach(track => {
    pc.addTrack(track, localStream);
  });

  // Receive remote stream
  pc.ontrack = e => {
    remoteVideo.srcObject = e.streams[0];
  };

  pc.onicecandidate = e => {
    if (e.candidate) {
      socket.emit("candidate", e.candidate);
    }
  };
}

/* CALL */
callBtn.onclick = async () => {
  createPeer();

  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  socket.emit("offer", offer);

  hangupBtn.disabled = false;
  callBtn.disabled = true;
};

/* SOCKET SIGNALING */
socket.on("offer", async offer => {
  createPeer();
  await pc.setRemoteDescription(offer);

  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  socket.emit("answer", answer);

  hangupBtn.disabled = false;
});

socket.on("answer", async answer => {
  await pc.setRemoteDescription(answer);
});

socket.on("candidate", async candidate => {
  await pc.addIceCandidate(candidate);
});

hangupBtn.onclick = () => {
  // 1️⃣ Close peer connection
  if (pc) {
    pc.ontrack = null;
    pc.onicecandidate = null;
    pc.close();
    pc = null;
  }

  // 2️⃣ Stop local camera & mic
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
    localStream = null;
  }

  // 3️⃣ Clear video elements
  localVideo.srcObject = null;
  remoteVideo.srcObject = null;

  // 4️⃣ Reset UI
  hangupBtn.disabled = true;
  callBtn.disabled = true;
  startBtn.disabled = false;
};
