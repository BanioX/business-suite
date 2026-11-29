import { typeText } from './schema';
import type { OfferedTool } from './toolbox';

/**
 * The tools as one typed description a model writes code against: «record these five entries» as
 * one piece of code instead of one round with the model per step (order W0-04, step 2). The text
 * is generated from the same contract as the client and checked against it in a test.
 *
 * This package only writes the text. It runs no code: a sandbox without network and without
 * access to the storage, which turns code into a proposal, is debt TD-172. What the code may do
 * is already fixed here: a command only records a step of the proposal and gives nothing back; a
 * query reads and gives its result.
 */

interface Tree {
  tools: OfferedTool[];
  children: Map<string, Tree>;
}

function tree(tools: readonly OfferedTool[]): Tree {
  const root: Tree = { tools: [], children: new Map() };
  for (const tool of tools) {
    const segments = tool.operation.split('.');
    let node = root;
    for (const segment of segments.slice(0, -1)) {
      let child = node.children.get(segment);
      if (child === undefined) {
        child = { tools: [], children: new Map() };
        node.children.set(segment, child);
      }
      node = child;
    }
    node.tools.push(tool);
  }
  return root;
}

function note(text: string, indent: string): string {
  return `${indent}/** ${text.replaceAll('*/', '* /').replaceAll('\n', ' ')} */\n`;
}

function render(node: Tree, indent: string): string {
  const calls = node.tools.map((tool) => {
    const last = tool.operation.split('.').at(-1) ?? tool.operation;
    const input = typeText(tool.inputSchema, indent);
    const result =
      tool.kind === 'command' ? 'void' : `Promise<${typeText(tool.outputSchema, indent)}>`;
    return `${note(tool.description, indent)}${indent}${last}(input: ${input}): ${result};`;
  });
  const spaces = [...node.children].map(
    ([segment, child]) => `${indent}${segment}: {\n${render(child, `${indent}  `)}\n${indent}};`,
  );
  return [...calls, ...spaces].join('\n');
}

/**
 * The TypeScript description of the tools, as text. It declares one constant, `api`, with one
 * method for every tool, nested by the segments of the operation name. Pass the tools one person
 * is offered (`toolbox.offeredTo(person)`), so the text holds nothing the person may not use and
 * nothing a model may not see.
 */
export function describeCodeInterface(tools: readonly OfferedTool[]): string {
  return [
    '// The steps below are recorded as a proposal. Nothing runs until the person confirms.',
    '// A command records a step and returns nothing; a query returns its result.',
    'declare const api: {',
    render(tree(tools), '  '),
    '};',
    '',
  ].join('\n');
}
