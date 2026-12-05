"""
python_utils/password_audit.py
────────────────────────────────────────────────────────────────────────────
Standalone Python module for password strength analysis and audit logic.

Usage (for prototyping / college demo):
    python password_audit.py

The JS app calls equivalent logic on-device; this file is the reference
implementation and can be run independently to demo the Security Audit module.
"""

import re
import hashlib
import math
from collections import Counter
import sys
import io

# Fix encoding for Windows terminals to support emoji
if sys.stdout.encoding.lower() not in ('utf-8', 'utf8'):
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')


# ─── Strength Scoring ────────────────────────────────────────────────────────

def score_password(password: str) -> dict:
    """
    Returns a dict with:
        score   : 0–5
        label   : 'Weak' / 'Fair' / 'Good' / 'Strong' / 'Very Strong'
        issues  : list of human-readable weakness descriptions
        entropy : estimated bits of entropy
    """
    issues = []
    score  = 0

    if len(password) >= 8:
        score += 1
    else:
        issues.append("Too short (min 8 characters)")

    if len(password) >= 12:
        score += 1
    elif len(password) >= 8:
        issues.append("Could be longer (12+ recommended)")

    has_upper = bool(re.search(r'[A-Z]', password))
    has_lower = bool(re.search(r'[a-z]', password))
    if has_upper and has_lower:
        score += 1
    else:
        issues.append("Mix uppercase and lowercase letters")

    has_digit = bool(re.search(r'\d', password))
    if has_digit:
        score += 1
    else:
        issues.append("Add at least one number")

    has_special = bool(re.search(r'[^A-Za-z0-9]', password))
    if has_special:
        score += 1
    else:
        issues.append("Add at least one special character (!@#$...)")

    # Entropy estimate
    charset = 0
    if has_lower:   charset += 26
    if has_upper:   charset += 26
    if has_digit:   charset += 10
    if has_special: charset += 32
    entropy = len(password) * math.log2(charset) if charset else 0

    labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong']
    return {
        'score':   score,
        'label':   labels[score],
        'issues':  issues,
        'entropy': round(entropy, 1),
    }


# ─── Reuse Detection ─────────────────────────────────────────────────────────

def find_reused(credentials: list[dict]) -> list[str]:
    """
    Given a list of credential dicts with 'site' and 'password' keys,
    returns site names where the password is shared with another entry.
    """
    from collections import defaultdict
    groups = defaultdict(list)
    for cred in credentials:
        groups[cred['password']].append(cred['site'])
    reused = []
    for sites in groups.values():
        if len(sites) > 1:
            reused.extend(sites)
    return reused


# ─── Breach Check (k-anonymity model) ────────────────────────────────────────

def sha1_prefix(password: str) -> tuple[str, str]:
    """
    Returns (prefix, suffix) of the SHA-1 hash for Have I Been Pwned
    k-anonymity API. The prefix (first 5 chars) is sent to the API;
    the suffix is checked locally. Plaintext never leaves the device.
    """
    digest = hashlib.sha1(password.encode()).hexdigest().upper()
    return digest[:5], digest[5:]


# ─── Vault Audit ─────────────────────────────────────────────────────────────

def audit_vault(credentials: list[dict]) -> dict:
    """
    Full audit of a credentials list.
    Returns an overall security score (0–100) and per-entry results.
    """
    if not credentials:
        return {'overall': 100, 'entries': []}

    results = []
    reused_sites = set(find_reused(credentials))

    for cred in credentials:
        strength = score_password(cred['password'])
        is_reused = cred['site'] in reused_sites
        if is_reused:
            strength['issues'].append("Password reused on multiple sites")

        results.append({
            'site':     cred['site'],
            'username': cred.get('username', ''),
            'score':    strength['score'],
            'label':    strength['label'],
            'issues':   strength['issues'],
            'reused':   is_reused,
        })

    # Overall score: average of per-entry scores, penalise reuse
    avg = sum(r['score'] for r in results) / len(results)
    penalty = len(reused_sites) * 5
    overall = max(0, round((avg / 5) * 100 - penalty))

    return {'overall': overall, 'entries': results}


# ─── Demo ────────────────────────────────────────────────────────────────────

if __name__ == '__main__':
    sample_vault = [
        {'site': 'gmail.com',    'username': 'alice@gmail.com', 'password': 'hunter2'},
        {'site': 'github.com',   'username': 'alice',           'password': 'Tr0ub4dor&3!'},
        {'site': 'facebook.com', 'username': 'alice@gmail.com', 'password': 'hunter2'},   # reuse
        {'site': 'amazon.com',   'username': 'alice@gmail.com', 'password': 'Amazon@2024!'},
    ]

    report = audit_vault(sample_vault)
    print(f"\n🛡️  Overall Security Score: {report['overall']}/100\n")
    print(f"{'Site':<20} {'Strength':<12} {'Score':<7} Issues")
    print("─" * 70)
    for entry in report['entries']:
        tag = ' ⚠️ REUSED' if entry['reused'] else ''
        print(f"{entry['site']:<20} {entry['label']:<12} {entry['score']}/5   {', '.join(entry['issues']) or '✅ None'}{tag}")

    print("\n──── Single password check ────")
    pw = "MyS3cur3P@ss!"
    result = score_password(pw)
    print(f"Password : {pw}")
    print(f"Score    : {result['score']}/5  ({result['label']})")
    print(f"Entropy  : {result['entropy']} bits")
    if result['issues']:
        print(f"Issues   : {', '.join(result['issues'])}")

    print("\n──── k-Anonymity HIBP prefix ────")
    prefix, suffix = sha1_prefix(pw)
    print(f"Send to HIBP API : /range/{prefix}")
    print(f"Check locally    : suffix = {suffix}")
    print("(Plaintext password is never transmitted)")
