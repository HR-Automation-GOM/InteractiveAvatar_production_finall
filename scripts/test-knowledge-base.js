#!/usr/bin/env node

/**
 * Test script to verify knowledge base creation and connection
 * Run with: node scripts/test-knowledge-base.js
 */

const testKnowledgeBase = async () => {
  console.log('🧪 Testing Knowledge Base Creation...\n');

  try {
    // Test knowledge base creation
    const response = await fetch('http://localhost:3001/api/create-knowledge-base', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        candidateName: 'Test Candidate',
        position: 'Software Engineer',
        company: 'Tech Corp',
        resumeText: 'Experienced software engineer with 5+ years in full-stack development. Proficient in React, Node.js, Python, and AWS. Led multiple projects and mentored junior developers. Strong problem-solving skills and experience with agile methodologies.',
        jobDescription: 'We are looking for a skilled software engineer to join our team. The ideal candidate should have experience with modern web technologies, cloud platforms, and agile development practices. Must be able to work in a team environment and mentor junior developers.',
      }),
    });

    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Knowledge Base Created Successfully!');
      console.log(`📝 ID: ${data.knowledgeBaseId}`);
      console.log(`📊 Status: ${data.success ? 'Success' : 'Failed'}`);
      console.log(`💬 Message: ${data.message}`);
      
      // Validate knowledge base ID
      const kbId = data.knowledgeBaseId;
      const isValid = kbId && kbId.length >= 10 && !kbId.startsWith('kb_fallback_');
      
      if (isValid) {
        console.log('\n🎯 Knowledge Base ID is valid for avatar connection');
        console.log('🚀 Ready to test with avatar interview!');
        
        // Test the prompt content
        if (data.prompt) {
          console.log('\n📋 Generated Prompt Preview:');
          console.log(data.prompt.substring(0, 200) + '...');
          
          // Check for critical rules
          const hasCriticalRules = data.prompt.includes('NEVER ask generic questions') && 
                                 data.prompt.includes('ONLY ask specific, resume-based questions');
          
          if (hasCriticalRules) {
            console.log('✅ Prompt contains critical rules to prevent generic questions');
          } else {
            console.log('⚠️  Prompt may be missing critical rules');
          }
        }
        
      } else {
        console.log('\n❌ Knowledge Base ID appears to be invalid or fallback');
        console.log('🔍 This may cause avatar to ask generic questions');
      }
      
    } else {
      console.log('❌ Failed to create knowledge base');
      console.log(`Error: ${data.error || 'Unknown error'}`);
    }
    
  } catch (err) {
    console.error('💥 Error testing knowledge base:', err.message);
    console.log('\n💡 Make sure your Next.js app is running on localhost:3000');
    console.log('💡 Check that HEYGEN_API_KEY environment variable is set');
  }
};

// Run the test
testKnowledgeBase().then(() => {
  console.log('\n🏁 Test completed');
  process.exit(0);
}).catch((err) => {
  console.error('💥 Test failed:', err);
  process.exit(1);
});
