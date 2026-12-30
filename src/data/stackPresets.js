export const STACK_GROUPS = [
  {
    id: 'hardware',
    labelEs: 'Redes y Hardware',
    labelEn: 'Networking & Hardware',
    items: [
      { id: 'Ubiquiti', aliases: ['ubiquiti', 'unifi', 'dream machine', 'edgerouter', 'uisp'] },
      { id: 'Cisco', aliases: ['cisco', 'ios xe', 'meraki', 'asa ', 'webex'] },
      { id: 'Fortinet', aliases: ['fortinet', 'fortios', 'fortigate', 'fortiproxy'] },
      { id: 'MikroTik', aliases: ['mikrotik', 'routeros'] },
      { id: 'Palo Alto', aliases: ['palo alto', 'pan-os', 'globalprotect'] },
      { id: 'SonicWall', aliases: ['sonicwall'] },
      { id: 'QNAP', aliases: ['qnap'] },
      { id: 'Synology', aliases: ['synology'] },
      { id: 'TP-Link', aliases: ['tp-link', 'tplink'] },
      { id: 'NVIDIA', aliases: ['nvidia', 'geforce', 'rtx', 'cuda'] },
      { id: 'AMD', aliases: ['amd', 'ryzen', 'radeon', 'epyc'] },
      { id: 'Intel', aliases: ['intel', 'xeon', 'core ultra'] },
    ],
  },
  {
    id: 'software',
    labelEs: 'Software e Infraestructura',
    labelEn: 'Software & Infrastructure',
    items: [
      { id: 'Apache', aliases: ['apache', 'syncope', 'tomcat', 'struts', 'httpd'] },
      { id: 'Nginx', aliases: ['nginx', 'openresty'] },
      { id: 'Citrix', aliases: ['citrix', 'netscaler'] },
      { id: 'Docker', aliases: ['docker'] },
      { id: 'Kubernetes', aliases: ['kubernetes', 'k8s'] },
      { id: 'VMware', aliases: ['vmware', 'esxi', 'vcenter'] },
      { id: 'Ansible', aliases: ['ansible', 'ansible galaxy'] },
      { id: 'OpenSSL', aliases: ['openssl'] },
      { id: 'WordPress', aliases: ['wordpress'] },
      { id: 'GitHub', aliases: ['github'] },
      { id: 'GitLab', aliases: ['gitlab'] },
      { id: 'PostgreSQL', aliases: ['postgres', 'postgresql'] },
      { id: 'Oracle', aliases: ['oracle'] },
      { id: 'SAP', aliases: ['sap '] },
    ],
  },
  {
    id: 'os',
    labelEs: 'Sistemas Operativos',
    labelEn: 'Operating Systems',
    items: [
      { id: 'Linux', aliases: ['linux', 'linux kernel', 'kernel', 'systemd', 'glibc'] },
      { id: 'Windows', aliases: ['windows 10', 'windows 11', 'microsoft windows', 'windows'] },
      { id: 'Windows Server', aliases: ['windows server', 'active directory', 'exchange server', 'iis '] },
      { id: 'macOS', aliases: ['macos'] },
      { id: 'iOS', aliases: ['ios ', 'iphone', 'ipad', 'apple ios'] },
      { id: 'Android', aliases: ['android'] },
      { id: 'Ubuntu', aliases: ['ubuntu'] },
      { id: 'Debian', aliases: ['debian'] },
    ],
  },
];

export const ALIAS_MAP = new Map();
for (const group of STACK_GROUPS) {
  for (const item of group.items) {
    ALIAS_MAP.set(item.id.toLowerCase(), item.aliases);
  }
}
