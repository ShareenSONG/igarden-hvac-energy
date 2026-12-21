// Run locally. Read the secret through standard input, never through a URL or a command argument.
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {randomBytes,pbkdf2Sync,createCipheriv} from 'node:crypto';
const html=readFileSync(process.argv[2]);
const pass=readFileSync(0,'utf8').trim();
if(pass.length<24 || !html.subarray(0,15).toString().startsWith('<!doctype html>')) throw Error('Check input files');
const salt=randomBytes(16),iv=randomBytes(12);
const key=pbkdf2Sync(pass,salt,600000,32,'sha256');
const cipher=createCipheriv('aes-256-gcm',key,iv);
const encrypted=Buffer.concat([cipher.update(gzipSync(html,{level:9})),cipher.final()]);
writeFileSync(new URL('desk.bin',import.meta.url),Buffer.concat([Buffer.from([1]),salt,iv,encrypted,cipher.getAuthTag()]));
