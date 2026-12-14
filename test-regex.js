const mathRegex = /(\$\$)(.*?)\1|(\$)(.*?)\3/g;
console.log('Testing math regex:');

const test1 = '$E=mc^2$';
const match1 = mathRegex.exec(test1);
if (match1) {
  console.log('Test 1:', JSON.stringify({
    input: test1,
    match: match1[0],
    groups: {
      fullMatch: match1[0],
      dollar2Open: match1[1],
      dollar2Content: match1[2],
      dollar1Open: match1[3],
      dollar1Content: match1[4]
    }
  }, null, 2));
} else {
  console.log('Test 1: No match');
  // Try again since exec advances the position
  mathRegex.lastIndex = 0;
  const match1b = mathRegex.exec(test1);
  console.log('Test 1 retry:', match1b ? JSON.stringify({
    input: test1,
    match: match1b[0],
    groups: {
      fullMatch: match1b[0],
      dollar2Open: match1b[1],
      dollar2Content: match1b[2],
      dollar1Open: match1b[3],
      dollar1Content: match1b[4]
    }
  }, null, 2) : 'Still no match');
}

const test2 = '$$\\int_0^1 x^2 dx = \\frac{1}{3}$$';
let match2;
while ((match2 = mathRegex.exec(test2)) !== null) {
  console.log('Test 2:', JSON.stringify({
    input: test2,
    match: match2[0],
    groups: {
      fullMatch: match2[0],
      dollar2Open: match2[1],
      dollar2Content: match2[2],
      dollar1Open: match2[3],
      dollar1Content: match2[4]
    }
  }, null, 2));
}
if (!match2) {
  console.log('Test 2: No match');
}

// Reset for next test
mathRegex.lastIndex = 0;

const test3 = 'Text with $E=mc^2$ inline and $$\\sum_{i=1}^n i = \\frac{n(n+1)}{2}$$ display';
let match3;
console.log('Test 3 matches:');
while ((match3 = mathRegex.exec(test3)) !== null) {
  console.log('  Match:', JSON.stringify({
    input: test3,
    matchStart: match3.index,
    match: match3[0],
    groups: {
      dollar2Open: match3[1],
      dollar2Content: match3[2],
      dollar1Open: match3[3],
      dollar1Content: match3[4]
    }
  }));
}
