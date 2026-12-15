import test from 'node:test';
import assert from 'node:assert/strict';
import {createSocket} from 'node:dgram';
import {broadcastTargets,parseDiscovery,discoverHosts} from '../../../desktop/discovery.mjs';
const nonce='a'.repeat(24),reply=(p=3000,n=nonce)=>Buffer.from(`AFTERGLOW_HOST/1 ${n} ${p}`);
test('discovers only private IPv4 broadcast destinations and deduplicates them',()=>{
 const entry=(address,netmask,extra={})=>({family:'IPv4',address,netmask,...extra});
 assert.deepEqual(broadcastTargets({eth:[entry('192.168.2.10','255.255.255.0'),entry('192.168.2.11','255.255.255.0')],vpn:[entry('10.8.0.1','255.255.255.255')],public:[entry('8.8.8.8','255.255.255.0')],loop:[entry('127.0.0.1','255.0.0.0',{internal:true})]}),['192.168.2.255']);
});
test('uses source IP, validates nonce, private IP and actual TCP port, ignores own host',()=>{
 assert.deepEqual(parseDiscovery(reply(3005),'192.168.1.20',nonce,new Set()),{address:'192.168.1.20:3005'});
 for(const [data,ip,local] of [[reply(65536),'192.168.1.20',[]],[reply(0),'192.168.1.20',[]],[reply(3000,'b'.repeat(24)),'192.168.1.20',[]],[reply(),'8.8.8.8',[]],[reply(),'192.168.1.20',['192.168.1.20']],[Buffer.from('http://evil.com'),'192.168.1.20',[]]])assert.equal(parseDiscovery(data,ip,nonce,new Set(local)),null);
});
test('UDP discovery has bounded lifetime and closes on cancellation',async()=>{
 const listener=createSocket('udp4');await new Promise(resolve=>listener.bind(0,'127.0.0.1',resolve));
 try{
  const got=new Promise(resolve=>listener.once('message',(data)=>resolve(data.toString())));
  const result=discoverHosts({targets:['127.0.0.1'],port:listener.address().port,timeout:150});
  assert.match(await got,/^AFTERGLOW_DISCOVER\/1 [a-f0-9]{24}$/);assert.deepEqual(await result,[]);
  const controller=new AbortController();const canceled=discoverHosts({targets:['127.0.0.1'],port:listener.address().port,signal:controller.signal});controller.abort();assert.deepEqual(await canceled,[]);
 }finally{listener.close();}
});
