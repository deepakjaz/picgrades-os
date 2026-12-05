"""Step 157: turn a Wix data pull (Orders / CompanyQuota / Members_FullData JSON) into the PicGrades OS import file
for Admin › Order queue › Import from Wix. Same mapping as build_db.py; the server adds new rows and updates old ones
(orders by wixId, companies by wixId or name, users by email), so the file can be imported again safely.
Run: python3 tools/wix_delta.py raw.json wix-import.json"""
import json, math, sys, datetime
RAW = json.load(open(sys.argv[1]))
MULT = {96: 1, 72: 1.25, 48: 1.5, 24: 2}
def wixdate(v): return v['$date'][:19].replace('T', ' ') if isinstance(v, dict) and '$date' in v else ''
def dmy(s):
    try: return datetime.datetime.strptime((s or '').strip(), '%d/%m/%Y %H:%M:%S').strftime('%Y-%m-%d %H:%M:%S')
    except ValueError: return ''
def txt(v): return '' if v is None or str(v).strip().lower() in ('none', 'null') else str(v).strip()
RENAME = {'deepak@adcmediaa.com': 'deepak@picgrades.com', 'ashish@adcmediaa.com': 'ashish@picgrades.com'}
ADMINS = ['adcmediaa@gmail.com', 'deepakjaz@gmail.com', 'deepak@picgrades.com', 'ashish@picgrades.com']
companies = [{'companyName': c['companyName'].strip(), 'adminEmail': (c.get('adminEmail') or '').lower(), 'packageType': c.get('packageType') or '',
  'currency': c.get('currency') or 'INR', 'perImageRate': c.get('perImageCost') or 0, 'cullingRate': c.get('cullingCost') or 0,
  'totalQuota': c.get('totalQuota') or 0, 'usedQuota': c.get('usedQuota') or 0, 'totalImagesCulled': c.get('totalImagesCulled') or 0,
  'creditsEnabled': bool(c.get('enableCredits')), 'credits': c.get('credits') or 0, 'createdAt': wixdate(c.get('_createdDate')), 'wixId': c['_id']}
  for c in RAW.get('CompanyQuota', [])]
orders = []
for o in sorted(RAW.get('Orders', []), key=lambda o: wixdate(o.get('_createdDate'))):
    opts = o.get('editingOptions') or []; n = int(o.get('numberOfImages') or 0); hrs = int(o.get('hours') or 96)
    q = 0 if (len(opts) == 1 and opts[0] == 'Culling') else math.ceil(n * MULT.get(hrs, 1))
    q -= int(o.get('creditsRedeemed') or 0); st = o.get('status') or ''
    orders.append({'placedAt': dmy(o.get('timestamp')) or wixdate(o.get('_createdDate')), 'deliveryDue': dmy(o.get('tat')), 'hours': hrs, 'status': st,
      'companyName': (o.get('yourCompanyName') or '').strip(), 'email': (o.get('email') or '').lower(), 'fullName': o.get('fullName') or '',
      'mobile': str(o.get('mobileNumber') or ''), 'catalogName': o.get('catalogName') or '', 'numberOfImages': n, 'cullingImages': int(o.get('cullingImages') or 0),
      'editingOptions': ', '.join(opts), 'bwPercent': o.get('blackWhitePercentage') or '', 'creditsRedeemed': int(o.get('creditsRedeemed') or 0),
      'quotaUsed': max(0, q), 'perImageRate': o.get('perImagePrice') or 0, 'cullingRate': o.get('cullingPrice') or 0,
      'catalogLink': txt(o.get('weTransferSmashDropboxSendgbAnyCatalogLinks')), 'referenceLinks': txt(o.get('referenceImagesLinks')),
      'comments': txt(o.get('additionalComments')), 'lrFilesLink': txt(o.get('lrFiles')),
      'completedAt': wixdate(o.get('_updatedDate')) if 'completed' in st.lower() else '', 'source': 'wix', 'wixId': o['_id']})
users = []
for m in RAW.get('Members_FullData', []):
    email = RENAME.get((m.get('loginEmail') or '').lower(), (m.get('loginEmail') or '').lower())
    users.append({'email': email, 'name': ((m.get('firstName') or '') + ' ' + (m.get('lastName') or '')).strip(),
      'companyName': (m.get('customfields_contact_company') or '').strip(), 'role': 'admin' if email in ADMINS else 'client',
      'profession': m.get('custom_profession') or '', 'phone': m.get('phone') or '', 'status': 'Blocked' if m.get('status') == 'BLOCKED' else 'Active',
      'joinedAt': wixdate(m.get('_createdDate')), 'wixMemberId': m['_id']})
out = {'kind': 'picgrades-wix-import', 'pulledAt': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M'), 'companies': companies, 'orders': orders, 'users': users}
json.dump(out, open(sys.argv[2], 'w'), indent=1, ensure_ascii=False)
print('companies', len(companies), 'orders', len(orders), 'users', len(users))
