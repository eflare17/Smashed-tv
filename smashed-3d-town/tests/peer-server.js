// a little connection server on this machine, for the two-player tests
const {PeerServer}=require('peer');PeerServer({port:9000,host:'127.0.0.1',path:'/'});
