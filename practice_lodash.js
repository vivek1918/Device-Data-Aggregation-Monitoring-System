import _ from "lodash";

const numbers = [1, 2, 3, 4, 5, 6];
const nested = [1, [2, [3, [4]], 5]];
const users = [
  { id: 1, name: "Vivek", age: 21, gender: "male", salary: 50000 },
  { id: 2, name: "Ami", age: 22, gender: "female", salary: 60000 },
  { id: 3, name: "Rahul", age: 20, gender: "male", salary: 45000 },
  { id: 4, name: "Neha", age: 23, gender: "female", salary: 70000 }
];

console.log("first:", _.first(numbers));
console.log("last:", _.last(numbers));
console.log("nth:", _.nth(numbers, 2));

console.log("chunk:", _.chunk(numbers, 2));
console.log("difference:", _.difference(numbers, [1, 4, 5]));

console.log("drop:", _.drop(numbers, 2));
console.log("take:", _.take(numbers, 3));


console.log("uniq:", _.uniq([1,2,2,3,3,4]));

console.log("reverse:", _.reverse([...numbers]));


console.log("groupBy gender:", _.groupBy(users, "gender"));

console.log("orderBy salary desc:",
  _.orderBy(users, ["salary"], ["desc"])
);


console.log("filter males:",
  _.filter(users, { gender: "male" })
);

console.log("find first female:",
  _.find(users, { gender: "female" })
);

console.log("some salary > 65000:",
  _.some(users, user => user.salary > 65000)
);

console.log("every age > 18:",
  _.every(users, user => user.age > 18)
);


const obj = { a: 1, b: 2, c: 3 };

console.log("keys:", _.keys(obj));
console.log("values:", _.values(obj));

console.log("pick:", _.pick(obj, ["a", "c"]));
console.log("omit:", _.omit(obj, ["b"]));

console.log("merge:",
  _.merge({ a: 1 }, { b: 2 }, { a: 5 })
);


const str = "hello world lodash";

console.log("capitalize:", _.capitalize(str));
console.log("upperCase:", _.upperCase(str));
console.log("camelCase:", _.camelCase(str));
console.log("kebabCase:", _.kebabCase(str));


console.log("sum:", _.sum(numbers));
console.log("max:", _.max(numbers));
console.log("min:", _.min(numbers));

console.log("random number:", _.random(1, 100));

const grouped = _.groupBy(users, "gender");

const avgSalary = _.mapValues(grouped, group =>
  _.meanBy(group, "salary")
);

console.log("Average Salary:", avgSalary);

const highest = _.maxBy(users, "salary");
console.log("Highest Paid:", highest);