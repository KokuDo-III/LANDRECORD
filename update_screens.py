import os
import re

def update_file(path, hook, replacements):
    with open(path, 'r') as f:
        content = f.read()
    
    # insert hook after component definition
    component_name = path.split('/')[-1].replace('.jsx', '')
    if component_name == 'PropertyDetail':
        # Property detail needs ID
        content = re.sub(r'function PropertyDetail\(\) \{', 
                         r'import { useParams } from "react-router-dom";\nfunction PropertyDetail() {\n  const { id } = useParams();\n  const { data, loading } = window.useApi("/api/properties/" + (id || 1), null);\n  if (loading || !data) return <div className="p-8">Loading...</div>;', content)
        content = re.sub(r'const owners = \[.*?\];', 'const owners = data.owners || [];', content, flags=re.DOTALL)
        content = re.sub(r'const docs = \[.*?\];', 'const docs = data.documents || [];', content, flags=re.DOTALL)
        content = re.sub(r'const timeline = \[.*?\];', 'const timeline = data.timeline || [];', content, flags=re.DOTALL)
        
    elif component_name == 'OfficerMutationQueue':
        content = re.sub(r'function OfficerMutationQueue\(\) \{', 
                         r'function OfficerMutationQueue() {\n  const { data: rows, loading } = window.useApi("/api/officer/mutations", []);', content)
        content = re.sub(r'const rows = \[.*?\];', '', content, flags=re.DOTALL)
        
    elif component_name == 'AdminAnalytics':
        content = re.sub(r'function AdminAnalytics\(\) \{', 
                         r'function AdminAnalytics() {\n  const { data, loading } = window.useApi("/api/admin/analytics", null);\n  if (loading || !data) return <div className="p-8">Loading...</div>;', content)
        content = re.sub(r'const fraud = \[.*?\];', 'const fraud = data.fraudFlags || [];', content, flags=re.DOTALL)
    
    elif component_name == 'AdminAuction':
        content = re.sub(r'function AdminAuction\(\) \{', 
                         r'function AdminAuction() {\n  const { data, loading } = window.useApi("/api/admin/auctions", null);\n  if (loading || !data) return <div className="p-8">Loading...</div>;', content)
        content = re.sub(r'const auctions = \[.*?\];', 'const auctions = data.auctions || [];', content, flags=re.DOTALL)

    elif component_name == 'MutationForm':
        content = re.sub(r'function MutationForm\(\) \{', 
                         r'function MutationForm() {\n  const { data: props, loading } = window.useApi("/api/properties", []);\n  if (loading || !props) return <div className="p-8">Loading...</div>;', content)
        content = re.sub(r'const props = \[.*?\];', '', content, flags=re.DOTALL)

    with open(path, 'w') as f:
        f.write(content)

update_file('resources/js/screens/PropertyDetail.jsx', '', [])
update_file('resources/js/screens/OfficerMutationQueue.jsx', '', [])
update_file('resources/js/screens/AdminAnalytics.jsx', '', [])
update_file('resources/js/screens/AdminAuction.jsx', '', [])
update_file('resources/js/screens/MutationForm.jsx', '', [])

