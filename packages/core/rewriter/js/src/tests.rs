//! Behavioural tests for what the rewriter does to URLs in a script, and the
//! shape of what it emits. A fake URL rewriter stands in for the codec.

use std::error::Error;

use oxc::allocator::{Allocator, StringBuilder};

use crate::{
	Rewriter,
	cfg::{Config, Flags, IncumbencyMode, PREFIX, UrlRewriter},
};

struct FakeUrls;

impl UrlRewriter for FakeUrls {
	fn rewrite(
		&self,
		_cfg: &Config,
		flags: &Flags,
		url: &str,
		builder: &mut StringBuilder,
		module: bool,
	) -> Result<(), Box<dyn Error + Sync + Send>> {
		builder.push_str("ENC(");
		builder.push_str(&flags.base);
		builder.push('|');
		builder.push_str(url);
		builder.push(')');
		if module {
			builder.push_str("?mod");
		}
		Ok(())
	}
}

fn config() -> Config {
	let s = |x: &str| x.to_string();
	Config {
		prefix: s(PREFIX),
		wrapfn: s("$wrap"),
		wrappropertybase: s("$pl_"),
		wrappropertyfn: s("$prop"),
		callfn: s("$call"),
		cleanrestfn: s("$clean"),
		importfn: s("$import"),
		rewritefn: s("$rewrite"),
		metafn: s("$meta"),
		pushsourcemapfn: s("$pushsourcemap"),
		registerrealmfn: s("$registerrealm"),
		trysetfn: s("$tryset"),
		templocid: s("$temploc"),
		tempreceiverid: s("$tempreceiver"),
		tempcalleeid: s("$tempcallee"),
		tempunusedid: s("$tempunused"),
	}
}

fn flags(is_module: bool, sourcemaps: bool) -> Flags {
	Flags {
		base: "https://site.test/dir/app.js".to_string(),
		base_literal: "https://site.test/dir/app.js".to_string(),
		sourcetag: "tag1".to_string(),
		script_id: "0".to_string(),
		is_module,
		capture_errors: false,
		do_sourcemaps: sourcemaps,
		inline_sourcemap: false,
		disable_computed_wrap: false,
		destructure_rewrites: true,
		handler_prelude: String::new(),
		incumbency: IncumbencyMode::None,
		initiator_origin: String::new(),
	}
}

fn rewrite_with(js: &str, is_module: bool, sourcemaps: bool) -> (String, Vec<u8>) {
	let alloc = Allocator::new();
	let rewriter = Rewriter::new();
	let out = rewriter
		.rewrite(&alloc, js, config(), flags(is_module, sourcemaps), &FakeUrls)
		.expect("rewrite failed");
	(
		String::from_utf8(out.js.to_vec()).unwrap(),
		out.sourcemap.to_vec(),
	)
}

fn rewrite(js: &str) -> String {
	rewrite_with(js, false, false).0
}

#[test]
fn dynamic_import_goes_through_the_import_function() {
	let out = rewrite(r#"const m = import("./mod.js");"#);
	assert!(out.contains(r#"$import("https://site.test/dir/app.js","#), "{out}");
	assert!(out.contains(r#""./mod.js""#), "specifier is resolved at run time: {out}");
	assert!(!out.contains(" import("), "{out}");
}

#[test]
fn dynamic_import_with_computed_specifier() {
	let out = rewrite("async function f(n) { return import(`./m-${n}.js`); }");
	assert!(out.contains("$import(\"https://site.test/dir/app.js\","), "{out}");
	assert!(out.contains("`./m-${n}.js`"), "template untouched: {out}");
}

#[test]
fn static_imports_and_reexports_are_rewritten_as_modules() {
	let (out, _) = rewrite_with(
		"import a from './a.js'; export * from './b.js'; import 'bare'; import c from 'https://x.test/c.js';",
		true,
		false,
	);
	assert!(out.contains(&format!("\"{PREFIX}ENC(https://site.test/dir/app.js|./a.js)?mod\"")), "{out}");
	assert!(out.contains(&format!("\"{PREFIX}ENC(https://site.test/dir/app.js|./b.js)?mod\"")), "{out}");
	assert!(out.contains(&format!("\"{PREFIX}ENC(https://site.test/dir/app.js|https://x.test/c.js)?mod\"")), "{out}");
	// a bare specifier is for the import map to resolve, so it is left alone
	assert!(out.contains("import 'bare'"), "{out}");
}

#[test]
fn import_meta_is_wrapped() {
	let (out, _) = rewrite_with("console.log(import.meta.url);", true, false);
	assert!(out.contains("$meta(import.meta,\"https://site.test/dir/app.js\")"), "{out}");
	assert!(!out.contains("(import.meta.url)"), "{out}");
}

#[test]
fn template_literals_with_urls_are_left_alone() {
	let src = "const u = `https://example.com/a?b=${x}#c`; fetch(`/api/${id}`);";
	let out = rewrite(src);
	assert!(out.contains("`https://example.com/a?b=${x}#c`"), "{out}");
	assert!(out.contains("`/api/${id}`"), "{out}");
	assert!(!out.contains(PREFIX), "no static rewriting of template text: {out}");
}

#[test]
fn workers_are_resolved_by_the_runtime_not_the_text() {
	// the Worker and SharedWorker constructors are wrapped at run time (the
	// client rewrites the URL they are given, with the right base and module
	// flag), so the literal must reach them exactly as written
	let out = rewrite(r#"const w = new Worker("./w.js", { type: "module" }); const s = new SharedWorker("/shared.js");"#);
	assert!(out.contains(r#"new Worker("./w.js", { type: "module" })"#), "{out}");
	assert!(out.contains(r#"new SharedWorker("/shared.js")"#), "{out}");
	assert!(!out.contains(PREFIX), "{out}");
}

#[test]
fn a_string_that_only_looks_like_a_url_is_not_touched() {
	let src = r#"const label = "see https://example.com/page for details"; const x = "javascript:void(0)"; const k = { "https://a.test": 1 };"#;
	let out = rewrite(src);
	assert_eq!(out, src);
}

#[test]
fn output_keeps_every_line_where_it_was() {
	let src = "import a from './a.js';\nconst l = 1;\n\n/* multi\nline */\nconst m = import('./b.js'); // end\nconsole.log(location.href,\n  import.meta.url);\n";
	let (out, _) = rewrite_with(src, true, true);
	assert_eq!(out.matches('\n').count(), src.matches('\n').count(), "{out}");
	// line N of the input is line N of the output, so a stack trace points at the right line
	for (i, (a, b)) in src.lines().zip(out.lines()).enumerate() {
		let key = a.trim().split(' ').next().unwrap_or("");
		assert!(key.is_empty() || b.contains(key) || b.contains("$"), "line {i}: {a:?} became {b:?}");
	}
}

#[test]
fn sourcemap_records_every_change_and_is_empty_when_there_are_none() {
	let (_, none) = rewrite_with("const x = 1;", false, true);
	let count = |m: &[u8]| u32::from_le_bytes(m[..4].try_into().unwrap());
	assert_eq!(count(&none), 0);
	let (_, some) = rewrite_with("const a = location; const b = import('./x.js');", false, true);
	assert!(count(&some) >= 2, "location and import() are each a change");
}

#[test]
fn unsafe_globals_are_wrapped() {
	let out = rewrite("const l = location; top.x = 1;");
	assert!(out.contains("$wrap(location)"), "{out}");
	assert!(out.contains("$wrap(top)"), "{out}");
}
